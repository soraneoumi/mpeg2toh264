//! Decoding the units a decode-mode session hands out, one picture at a time.

use crate::error::{bail, Result};
use crate::mpeg2::constants::PictureType;
use crate::mpeg2::decode::{DecodedFrame, Decoder, DisplayOrder, Reorderable};
use crate::mpeg2::headers::{
    parse_elementary_stream, picture_display_size, picture_matrix, Picture, YcbcrMatrix,
};
use crate::VideoPicture;

/// A decoded picture to show, with what the stream and its unit say about
/// showing it.
pub struct ShownFrame {
    pub frame: DecodedFrame,
    pub matrix: YcbcrMatrix,
    pub display_width: u32,
    pub display_height: u32,
    /// Presentation time in seconds, as the unit gave it.
    pub time: f64,
    /// How long it is shown, in seconds, as the unit gave it.
    pub duration: f64,
}

impl Reorderable for ShownFrame {
    fn picture_type(&self) -> PictureType {
        self.frame.picture_type()
    }

    fn shown_after(&self, held: &Self) -> bool {
        self.time > held.time
    }
}

/// Where one plane sits when the three are packed one after another.
#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub struct PackedPlane {
    pub offset: usize,
    /// The coded line length.
    pub stride: usize,
    /// `stride * (rows - 1) + width`: the last line stops at its visible end.
    pub len: usize,
}

/// Y, Cb and Cr of `frame` packed with their coded strides.
pub fn packed_planes(frame: &DecodedFrame) -> [PackedPlane; 3] {
    let mut offset = 0;
    [0, 1, 2].map(|component| {
        let plane = frame.plane(component);
        let len = plane.stride * (plane.height - 1) + plane.width;
        let packed = PackedPlane {
            offset,
            stride: plane.stride,
            len,
        };
        offset += len;
        packed
    })
}

/// Decodes units in decode order, keeping references from one to the next,
/// and hands out what they show in display order, as [`DisplayOrder`] puts
/// it: an I or P picture comes out once the next one is decoded, so it waits
/// across the end of its unit. The order is that of the times the units gave,
/// also where an I or P picture was lost before it reached a unit.
///
/// Nothing is decoded after [`Self::reset`], or after a unit or picture that
/// failed, until an I picture arrives; a B picture is decoded only with two
/// references. A failure is reported for its own unit and leaves the decoder
/// usable, still holding the picture it was holding back.
pub struct UnitDecoder {
    decoder: Decoder,
    awaiting_intra: bool,
    data: Vec<u8>,
    pictures: Vec<Picture>,
    /// The unit's coded frames to decode, in decode order.
    order: Vec<VideoPicture>,
    next: usize,
    display: DisplayOrder<ShownFrame>,
}

impl Default for UnitDecoder {
    fn default() -> Self {
        Self::new()
    }
}

impl UnitDecoder {
    pub fn new() -> Self {
        Self {
            decoder: Decoder::new(),
            awaiting_intra: true,
            data: Vec::new(),
            pictures: Vec::new(),
            order: Vec::new(),
            next: 0,
            display: DisplayOrder::new(),
        }
    }

    /// Forget the references, the unit in hand and the picture held back, as
    /// for a jump.
    pub fn reset(&mut self) {
        self.decoder.reset();
        self.awaiting_intra = true;
        self.order.clear();
        self.next = 0;
        self.display = DisplayOrder::new();
    }

    /// Take a unit: its bytes, whether references from before it must be
    /// dropped, and its coded frames in decode order, with indices into the
    /// pictures `parse_elementary_stream` finds in it.
    ///
    /// A restart keeps the picture held back: it is shown before anything
    /// decoded after it.
    pub fn begin(
        &mut self,
        data: &[u8],
        restart: bool,
        frames: impl IntoIterator<Item = VideoPicture>,
    ) -> Result<usize> {
        self.order.clear();
        self.next = 0;
        if restart {
            self.decoder.reset();
            self.awaiting_intra = true;
        }
        self.data.clear();
        self.data.extend_from_slice(data);
        self.order.extend(frames);
        let checked = parse_elementary_stream(&self.data).and_then(|pictures| {
            let count = pictures.len();
            if let Some(frame) = self.order.iter().find(|frame| {
                frame.picture >= count
                    || frame
                        .second_field
                        .is_some_and(|second| second != frame.picture + 1 || second >= count)
            }) {
                bail!(
                    "the unit has {count} pictures and no frame at {}, {:?}",
                    frame.picture,
                    frame.second_field
                );
            }
            Ok(pictures)
        });
        match checked {
            Ok(pictures) => {
                self.pictures = pictures;
                Ok(self.order.len())
            }
            Err(error) => {
                self.order.clear();
                self.lose_references();
                Err(error)
            }
        }
    }

    /// Decode the next frame of the unit and return the picture due for
    /// display, if one is: this one when it is a B picture shown before the
    /// one held back, the one held back otherwise. `show` is false for a
    /// picture needed only as a reference, which skips a B picture altogether.
    ///
    /// A picture the decoder refuses fails; after an I or P picture, decoding
    /// waits for the next I picture.
    pub fn next(&mut self, show: bool) -> Result<Option<ShownFrame>> {
        let Some(&frame) = self.order.get(self.next) else {
            bail!("the unit has no frames left to decode");
        };
        self.next += 1;
        let picture = &self.pictures[frame.picture];
        let kind = picture.header.picture_coding_type;
        if self.awaiting_intra && kind != PictureType::I {
            return Ok(None);
        }
        if kind == PictureType::B && (!show || self.decoder.references() < 2) {
            return Ok(None);
        }
        let second = frame.second_field.map(|index| &self.pictures[index]);
        match self.decoder.decode_frame(&self.data, picture, second) {
            Ok(decoded) => {
                self.awaiting_intra = false;
                if !show {
                    // An anchor that is only a reference still comes after
                    // the one held back.
                    return Ok(self.display.flush());
                }
                let (display_width, display_height) = picture_display_size(picture);
                Ok(self.display.push(ShownFrame {
                    frame: decoded,
                    matrix: picture_matrix(picture),
                    display_width,
                    display_height,
                    time: frame.time,
                    duration: frame.duration,
                }))
            }
            Err(error) => {
                // A lost reference would leave everything up to the next I
                // picture predicted from the wrong one.
                if kind != PictureType::B {
                    self.lose_references();
                }
                Err(error)
            }
        }
    }

    /// The picture held back, which nothing decoded later can come before: at
    /// the end of the input, or when decoding gives up on the units after it.
    pub fn flush(&mut self) -> Option<ShownFrame> {
        self.display.flush()
    }

    /// The picture held back until one shown after it is decoded.
    pub fn held(&self) -> Option<&ShownFrame> {
        self.display.held()
    }

    fn lose_references(&mut self) {
        self.decoder.reset();
        self.awaiting_intra = true;
    }
}
