//! Reordering decoded frames from decode order to display order.

use crate::mpeg2::constants::PictureType;
use crate::mpeg2::decode::frame::DecodedFrame;

/// A decoded frame, or a frame with what its caller keeps beside it.
pub trait Reorderable {
    fn picture_type(&self) -> PictureType;

    /// Whether this frame is shown after `held`, for frames that carry the
    /// time they are shown at. A frame that carries none follows the order
    /// the stream was coded in.
    fn shown_after(&self, _held: &Self) -> bool {
        false
    }
}

impl Reorderable for DecodedFrame {
    fn picture_type(&self) -> PictureType {
        self.info().picture_type
    }
}

/// The standard reordering of H.262 6.1.1.11: a B frame is shown as soon as
/// it is decoded, an I or P frame when the next I or P frame arrives, and
/// the last one when the stream ends.
///
/// That is display order for a stream whose I and P frames all arrived. A B
/// frame is coded after the I or P frame it is shown before, so where that
/// frame was lost on the way, the B frames coded after it meet the frame held
/// back from before the loss, which they are shown after. Such a B frame,
/// which [`Reorderable::shown_after`] tells, takes the held frame's place as
/// the lost frame would have: the held frame comes out now, and the B frame
/// once a frame shown after it arrives. Shown as soon as it is decoded, it
/// would come out ahead of a frame from before it.
pub struct DisplayOrder<F = DecodedFrame> {
    held: Option<F>,
}

impl<F> Default for DisplayOrder<F> {
    fn default() -> Self {
        Self { held: None }
    }
}

impl<F: Reorderable> DisplayOrder<F> {
    pub fn new() -> Self {
        Self::default()
    }

    /// Take the next frame in decode order and return the frame to display
    /// next, if one is due.
    pub fn push(&mut self, frame: F) -> Option<F> {
        let before_held = frame.picture_type() == PictureType::B
            && !self
                .held
                .as_ref()
                .is_some_and(|held| frame.shown_after(held));
        if before_held {
            Some(frame)
        } else {
            self.held.replace(frame)
        }
    }

    /// The frame still held, at the end of the stream.
    pub fn flush(&mut self) -> Option<F> {
        self.held.take()
    }

    /// The frame waiting for the next one shown after it.
    pub fn held(&self) -> Option<&F> {
        self.held.as_ref()
    }
}
