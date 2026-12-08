/// <reference types="vite/client" />

/**
 * The page's half: a media element, a worker, and the wiring between them.
 *
 * Everything expensive happens in the worker -- fetching, converting, and on
 * browsers that allow it Media Source Extensions too. What is left here is
 * attaching the source to the element, moving the playhead, and telling the
 * worker where playback has got to.
 */
import {
  mediaSourceConstructsInWorker,
  mediaSourceSupports,
  MseSink,
} from "./mse.js";
import {
  DEFAULT_KEEP_BEHIND_SECONDS,
  DEFAULT_MAX_AHEAD_SECONDS,
  DEFAULT_QUEUE_HIGH_WATER_MARK,
  PICTURE_NEED_AHEAD_SECONDS,
  PICTURE_NEED_INTERVAL_MS,
  PLAYHEAD_REPORT_INTERVAL_MS,
  type AudioTracks,
  type Command,
  type DecodedPicture,
  type Notification,
  type PlayerState,
  type PrivateStream,
  type Progress,
  type Scan,
  type TimedScan,
  type VideoState,
  type Services,
  type SinkKind,
  type Stats,
  type Timing,
  type TimingMark,
} from "./protocol.js";
import bundledWorkerURL from "./worker.ts?worker&url";
import { DisplayLock } from "./display-lock.js";
import { MediaTakeover, Ready } from "./media-takeover.js";
import { ScreenAwake } from "./screen-awake.js";
import { SoundOutput } from "./sound-output.js";
import { SoundClock, type SoundPosition } from "./sound/index.js";

/**
 * How long after it is asked for a placed start may be heard at the
 * earliest, besides the output latency: for the command to reach the
 * worklet before it renders that frame, which it does a device callback or
 * so ahead of the latency.
 */
const START_MARGIN_MS = 40;
/** How far ahead of its refresh a placed start is heard, in ms. */
const START_BEFORE_REFRESH_MS = 2;
/**
 * How close a reported speed has to be to one asked for to be it: the
 * display lock's adjustment is well within, the next speed one can ask for
 * well outside.
 */
const RATE_MATCH = 0.02;

/** The Worker URL emitted with this package for consumers that re-bundle the player. */
const mpeg2TsPlayerWorkerURL = bundledWorkerURL;

/**
 * How far from the edge of a buffered range still counts as being at it.
 *
 * A media element stops a little before the last sample it holds -- it will not
 * start a frame it cannot finish -- and the ranges are reported to whatever
 * precision the buffer keeps them in. Both are well inside a frame.
 */
const GAP_EPSILON = 0.1;

/**
 * The media element events worth timing, in the order they normally arrive.
 *
 * These are the second half of the picture: everything before `opened` is what
 * this library did, and these are what the browser made of it. `waiting` is
 * the odd one out -- it says playback ran dry, which is the same measurement
 * read from the other end.
 */
const TIMED_EVENTS: TimingMark[] = [
  "loadedmetadata",
  "loadeddata",
  "canplay",
  "playing",
  "waiting",
];

/**
 * Where a deinterlacer takes decoded pictures, which it then shows by the
 * media element's clock. Every pushed buffer comes back through `onrelease`
 * once, possibly as another ArrayBuffer object or detached.
 */
export interface PlayerDecodedVideo {
  push(picture: DecodedPicture): void;
  reset(): void;
  finish(): void;
  onrelease: ((data: ArrayBuffer) => void) | null;
  /** The sound's lead over the picture on the screen, in seconds; see `DisplayLock`. */
  avDifference(): number;
  /** Playback starts: media time `media` is heard at `wall`; see `DecodedVideoInput.startsAt`. */
  startsAt(media: number, wall: number): void;
  /** Where the renderer stands; see `DecodedVideoInput.rendererStatus`. */
  rendererStatus(): PlayerRendererStatus;
  /** Called when `rendererStatus()` may have changed. */
  onrendererstatus: (() => void) | null;
}

/** Where a deinterlacer's renderer stands; see `RendererStatus` in the yadif package. */
export type PlayerRendererStatus =
  | { state: "preparing" }
  | { state: "prepared" }
  | { state: "failed"; reason: string };

/**
 * The element events after which decoded pictures are asked for at once,
 * rather than at the next interval. `seeking` starts a new run of them.
 */
const NEED_EVENTS = ["seeked", "play", "ratechange"];

/** A replaceable deinterlacer controlled by the source picture timeline. */
export interface PlayerDeinterlacer {
  /**
   * Decoded pictures in. Where there is one the player decodes the video
   * itself and the element plays the sound alone; see
   * `Mpeg2TsPlayerOptions.softwareDecode`.
   */
  readonly decodedVideo?: PlayerDecodedVideo | null;
  /** Whether the deinterlacer, rather than the element, is showing the picture. */
  readonly running: boolean;
  /** Field information selected for the picture most recently presented. */
  readonly scan: Scan | null;
  enabled: boolean;
  videoTimeline: readonly VideoState[];
  destroy(): void;
}

export type PlayerDeinterlacerFactory = (
  video: HTMLVideoElement,
) => PlayerDeinterlacer;

export interface Mpeg2TsPlayerOptions {
  /** Where the `.wasm` is. Defaults to the copy sitting beside the worker. */
  wasmUrl?: string | URL;
  /** Where the module Worker is. Defaults to the copy emitted beside this package. */
  workerUrl?: string | URL;
  /**
   * Which side runs MediaSource. `'auto'` takes the worker wherever the
   * browser has MSE in Workers, and the page otherwise.
   */
  mediaSource?: "auto" | "worker" | "main";
  /**
   * Open a Managed Media Source where the browser has both.
   *
   * An iPhone has only the managed one and gets it whatever this says -- that
   * is what makes the player work there at all. Everywhere both exist the
   * plain one is used by default; setting this asks for the managed one, which
   * is how to see on a desktop what an iPhone will do with a stream.
   */
  preferManagedMediaSource?: boolean;
  /**
   * Number of MPEG-2 GOPs between recovery boundaries, a positive integer.
   * 24 by default. What a boundary does is up to `openGopRecovery`.
   */
  recoveryInterval?: number;
  /**
   * What a recovery boundary does with the leading pictures of an open GOP.
   * `recovery-point`, the default, keeps them; `discard` drops them and begins
   * again at the boundary's intra picture. Passthrough marks the fragment at
   * the boundary as a random access point either way; decoding sends the unit
   * with its references cleared only for `discard`.
   */
  openGopRecovery?: "recovery-point" | "discard";
  /**
   * Give each field of a complementary pair its own MP4 sample. On by default,
   * because both break where frame pictures give way to field pictures:
   * Firefox on Windows freezes, and a pair sharing one sample decodes to an
   * image of `CVFieldCount` 2 where a frame picture gives 1, which Safari fails
   * on because WebKit reuses the format description it cached from the first
   * decoded image. Only a sample boundary moves; the elementary stream is the
   * same either way. It applies to `passthrough`, the one mode with a video
   * track in the MP4.
   */
  splitFieldSamples?: boolean;
  /**
   * Raise the sound, in steps of 2^(1/4) -- about 1.5 dB -- so that 4 doubles
   * it. A broadcast leaves more headroom than playback wants, and a player
   * that re-encodes the sound can turn it up on the way; this does the same
   * without re-encoding, by adding to each channel's AAC `global_gain`. Mono
   * and dual mono count as stereo, since that is how they are played.
   *
   * Nothing limits what is raised past full scale: it clips where the sound
   * is output, as it would after any plain gain. 0 by default.
   */
  audioGainSteps?: number;
  /**
   * The same for sound of more than two channels, which a stereo listener
   * hears downmixed -- the centre and surrounds are added into the front pair,
   * so the same step takes it further towards clipping. Takes
   * `audioGainSteps` by default.
   */
  surroundAudioGainSteps?: number;
  /**
   * Carry the MPEG-2 video into the MP4 as it stands and let the browser
   * decode it, for a browser whose decoder takes MPEG-2 -- Safari on Apple
   * platforms is the one that does. The picture is the broadcast's own and the
   * packaging costs almost nothing.
   *
   * This is what a load falls back to where it cannot decode the video itself;
   * see `softwareDecode`. A browser without an MPEG-2 decoder plays none of it,
   * and says so by failing the load rather than by showing anything, so this is
   * worth checking with `supportsPassthrough()` before setting it.
   */
  passthrough?: boolean;
  /**
   * Which service to take, out of a transport stream carrying more than
   * one. Left unset, the first that turns up with a picture in it. The
   * `services` event says what a given input is offering.
   */
  serviceId?: number;
  /** Pause conversion above this many bytes waiting to be appended. */
  queueHighWaterMark?: number;
  /** Pause conversion while the buffer already reaches this far past the playhead. */
  maxAheadSeconds?: number;
  /** Seconds of played media to keep behind the playhead when evicting. */
  keepBehindSeconds?: number;
  /**
   * Whether to deinterlace what the element shows, and how. A transport stream
   * off the air is interlaced and stays that way through the conversion, so
   * without this the picture is combed wherever anything moved.
   *
   * The implementation is supplied separately through `deinterlacer`, so yadif,
   * bob, or another implementation can be selected without changing player.
   */
  deinterlace?: boolean;
  /** Construct the deinterlacer attached to this player's video element. */
  deinterlacer?: PlayerDeinterlacerFactory;
  /**
   * Decode the MPEG-2 in the worker and hand the pictures to the
   * deinterlacer, where it takes decoded pictures: the element then plays
   * only the sound, and its `videoWidth` is 0 (see `videoSize`). On by
   * default. A load decodes when a deinterlacer with a `decodedVideo` input
   * was given, this is not false, and the stream has AAC sound, which keeps
   * the clock. Otherwise it is carried as `passthrough` if that is set, and
   * fails if it is not: `load()` rejects and `error` is raised, saying why.
   */
  softwareDecode?: boolean;
}

export interface Mpeg2TsPlayerEventMap {
  statechange: CustomEvent<{ state: PlayerState }>;
  progress: CustomEvent<Progress>;
  stats: CustomEvent<Stats>;
  /**
   * What services the transport stream announced, and which of them is being
   * played. A recording of one programme announces one and there is nothing
   * to decide; one that carries a broadcaster's sub-channel as well leaves a
   * choice, which `serviceId` makes on the next `load()`. See `Services`.
   */
  services: CustomEvent<Services>;
  /**
   * What sound the programme is carrying and which of it is being taken.
   * Arrives once the program map has been read and again whenever either
   * changes -- a programme boundary that offers different streams, a broadcast
   * that turns dual mono on mid-programme, or a viewer's own choice taking
   * effect. `selectAudio` and `selectDualMono` are what act on it. See
   * `AudioTracks`.
   */
  audio: CustomEvent<AudioTracks>;
  /** A private_stream_1 (stream_id 0xbd) PES payload from the selected service. */
  private_stream_1: CustomEvent<PrivateStream>;
  /** A private_stream_2 (stream_id 0xbf) PES payload from the selected service. */
  private_stream_2: CustomEvent<PrivateStream>;
  /**
   * The input turned out to be one that can be seeked in, and this is how long
   * it is. Until this arrives -- and for a live stream it never does -- the
   * element has only what has been converted so far to offer a viewer.
   */
  seekable: CustomEvent<{ duration: number }>;
  /**
   * A step of the load happened, and this is how long it took to get there.
   * Every mark of one load is measured from the `load()` that started it, so
   * listening to this is enough to see where the time before the first frame
   * went. See `TimingMark` for the steps.
   */
  timing: CustomEvent<Timing>;
  /** Every failure, including the one that rejects a pending `load`. */
  error: CustomEvent<{ error: Error }>;
}

/**
 * Whether a worker can own the MediaSource.
 *
 * `canConstructInDedicatedWorker` is the feature detection the specification
 * provides, and it ships alongside the `srcObject` support a transferred
 * handle needs. Without it the page keeps the MediaSource, which is where
 * Firefox and Safari are today.
 *
 * The two implementations are asked separately, since a browser may expose one
 * to a worker and not the other: pass the same `preferManagedMediaSource` the
 * player will be given, or the answer is about the wrong one.
 */
export function supportsWorkerMediaSource(
  preferManagedMediaSource = false,
): boolean {
  return mediaSourceConstructsInWorker(preferManagedMediaSource);
}

/** What a passthrough load opens its SourceBuffer with. */
const PASSTHROUGH_MIME = 'video/mp4; codecs="mp4v.61"';

/**
 * Whether this browser decodes the MPEG-2 the `passthrough` option hands it.
 *
 * Passing the video through costs almost nothing and leaves the picture
 * exactly as it was broadcast, but it is only playable where the browser has
 * an MPEG-2 decoder, which is not something to assume: ask here first and
 * decode in software wherever the answer is no.
 *
 * The two implementations of Media Source Extensions answer for themselves, so
 * this takes the same `preferManagedMediaSource` the player will be given.
 */
export function supportsPassthrough(preferManagedMediaSource = false): boolean {
  return mediaSourceSupports(PASSTHROUGH_MIME, preferManagedMediaSource);
}

function toError(error: unknown): Error {
  return error instanceof Error ? error : new Error(String(error));
}

/** The one clock reading the page and the worker both understand. */
function now(): number {
  return performance.timeOrigin + performance.now();
}

/**
 * Plays an MPEG-2 transport stream in a `<video>`.
 *
 * ```ts
 * const player = new Mpeg2TsPlayer(video, { passthrough: true });
 * player.addEventListener('stats', (event) => show(event.detail.instantFps));
 * await player.load('https://example.com/video.ts');
 * ```
 *
 * `load` resolves once the source is attached and the first bytes are in, so
 * the element is playable; the conversion runs on past that and reports itself
 * through `progress`, `stats` and `statechange`. Failures always raise `error`,
 * and additionally reject a `load` that has not resolved yet.
 *
 * The video is decoded in software where a `deinterlacer` with a
 * `decodedVideo` input was given and the stream has AAC sound, and carried as
 * `passthrough` where that option is set and decoding is not possible. A load
 * that can do neither fails; see `softwareDecode`.
 *
 * Seeking looks after itself: where the input is a file whose length and whose
 * middle a server will serve, the element gets a duration and the player
 * answers a seek outside the buffer by reading the input again from there.
 * Where it is not -- a live stream, a server that refuses byte ranges -- the
 * viewer has what has been packaged so far.
 */
export class Mpeg2TsPlayer extends EventTarget {
  readonly video: HTMLVideoElement;

  readonly #options: Mpeg2TsPlayerOptions;
  readonly #sinkKind: SinkKind;
  #worker: Worker | null = null;
  /** Which load messages belong to. Bumped by every load and every stop. */
  #generation = 0;
  #state: PlayerState = "idle";
  /** The sink, when the page owns the MediaSource. */
  #sink: MseSink | null = null;
  #objectUrl: string | null = null;
  /** The `<source>` child a Managed Media Source needs; see #attachManaged. */
  #source: HTMLSourceElement | null = null;
  /** Whether remote playback was turned off here, and so is ours to turn back. */
  #disabledRemotePlayback = false;
  #playhead: ReturnType<typeof setInterval> | null = null;
  #pending: { resolve: () => void; reject: (error: Error) => void } | null =
    null;
  /** How long the input is, when it turned out to be one that can be seeked. */
  #duration: number | null = null;
  /**
   * A start hold the worker asked for. It arrives before the first
   * initialization segment, which is what creates the sink.
   */
  #startHold = 0;
  /** Source video properties indexed by presentation time. */
  #videoTimeline: VideoState[] = [];
  /** What sound the programme last said it was carrying. See `AudioTracks`. */
  #audio: AudioTracks | null = null;
  /** When `load()` was called, as epoch milliseconds; every mark counts from it. */
  #loadedAt = 0;
  /** When the last mark was, so each one can say what it cost on its own. */
  #markedAt = 0;
  /** Built the first time deinterlacing is turned on, and kept after that. */
  #deinterlacer: PlayerDeinterlacer | null = null;
  /** Whether deinterlacing was asked for. */
  #wanted = false;
  #destroyed = false;
  /** What the current load was asked for, so it can be loaded again. */
  #url = "";
  /** Whether the current load decodes the pictures here. */
  #decoding = false;
  /**
   * Whether the deinterlacer has been handed a picture. From then on it
   * shows only the pictures handed to it, so a load that passes the video
   * through needs another one.
   */
  #fedPictures = false;
  /**
   * Which run of pictures is wanted: a seek, or the worker throwing away
   * what it holds, starts another, and pictures of an older one are not
   * shown.
   */
  #epoch = 0;
  /**
   * Where the sink last put the playhead, until the `seeking` that follows:
   * one that finds the playhead there is that move, not the viewer's.
   */
  #placingAt: number | null = null;
  #needs: ReturnType<typeof setInterval> | null = null;
  #videoSize: { width: number; height: number } | null = null;
  /** Decode mode: the sound's way out, and the element's media interface. */
  #sound: SoundOutput | null = null;
  #takeover: MediaTakeover | null = null;
  #lock: DisplayLock | null = null;
  /** Decode mode: what keeps the screen on while the element plays. */
  #awake: ScreenAwake | null = null;
  #onPausedChange = (): void => this.#awake?.set(!this.video.paused);
  /**
   * The output device's drift the last load's lock learnt (see
   * `DisplayLock`), which the next starts from: the device is the context's,
   * which stays.
   */
  #drift = 0;
  /**
   * The context and the clock of what it plays, kept from load to load so
   * that the clock's mapping to wall time is settled before a load's first
   * pictures need it.
   */
  #context: AudioContext | null = null;
  #clock: SoundClock | null = null;
  /** Which dual-mono service was last chosen, which a new load keeps. */
  #dualMonoSub = false;
  /**
   * The step the pictures change on -- a field, or a frame of progressive
   * video -- in seconds, from the last picture pushed.
   */
  #gridStep: number | null = null;
  /**
   * Decode mode: where the current epoch starts, and whether each of the two
   * things playback waits for after a start or a seek is there -- the sound
   * buffered in the worklet, and the pictures of the start in the
   * deinterlacer: the one the start falls in and the one after it, with the
   * picture after that, which the deinterlacer filters the second against.
   * The worklet is told to play only once both are, so that the pictures
   * start with the sound rather than behind it.
   */
  #epochAt = 0;
  #soundReady = false;
  #pictureReady = false;
  /** Playback was asked to start and waits for a refresh it can be placed on (`#placeStart`). */
  #startWanted = false;
  /** The page was hidden or shown: see `#placeStart`. */
  #onVisibility = (): void => this.#placeStart();
  /** A playback speed asked for while playing that the worklet has not been seen to play at yet. */
  #rateChange: number | null = null;

  constructor(video: HTMLVideoElement, options: Mpeg2TsPlayerOptions = {}) {
    super();
    this.video = video;
    this.#options = options;
    const preference = options.mediaSource ?? "auto";
    this.#sinkKind =
      preference === "auto"
        ? supportsWorkerMediaSource(options.preferManagedMediaSource)
          ? "worker"
          : "main"
        : preference;
    this.video.addEventListener("seeking", this.#onSeeking);
    for (const name of NEED_EVENTS)
      this.video.addEventListener(name, this.#postNeed);
    for (const name of TIMED_EVENTS)
      this.video.addEventListener(name, this.#onTimedEvent);
    if (options.deinterlace) this.deinterlace = true;
  }

  get state(): PlayerState {
    return this.#state;
  }

  /**
   * How long the input is, or null while it is a stream that plays as it
   * arrives. The same number reaches the media element as its duration.
   */
  get duration(): number | null {
    return this.#duration;
  }

  /**
   * What sound the programme is carrying and which of it is being taken, or
   * null before its program map has been read. See `AudioTracks`.
   */
  get audio(): AudioTracks | null {
    return this.#audio;
  }

  /**
   * Take the sound from another of the service's streams from here on.
   *
   * From here on, and no further back: the fragments already converted carry
   * the sound they were made with and are in the buffer being played, so the
   * change arrives when the playhead reaches what is being converted now --
   * a few seconds on a live stream, and however far ahead the buffer has run
   * on a recording. Emptying the buffer to make it immediate would take the
   * picture with it.
   *
   * The PID is one of `audio.available`. One the program map has yet to name
   * is remembered until it does, so a page restoring a viewer's choice may
   * call this before the map arrives.
   */
  selectAudio(pid: number): void {
    this.#worker?.postMessage({
      type: "audio",
      id: this.#generation,
      pid,
      dualMonoSub: null,
    } satisfies Command);
  }

  /**
   * The same choice inside a dual-mono stream, where the two services are the
   * two channels of one stream rather than two streams.
   *
   * A bilingual broadcast in Japan is carried either way, and which way is not
   * the viewer's business: `audio.dualMono` says which control to offer. This
   * one describes nothing anew, so the change costs no restart point.
   */
  selectDualMono(sub: boolean): void {
    this.#dualMonoSub = sub;
    // Decode mode's worklet holds both services and switches at once.
    this.#sound?.control({ type: "dual-mono", sub });
    this.#worker?.postMessage({
      type: "audio",
      id: this.#generation,
      pid: null,
      dualMonoSub: sub,
    } satisfies Command);
  }

  /** Which side of the wire ended up owning the MediaSource. */
  get mediaSourceOwner(): SinkKind {
    return this.#sinkKind;
  }

  /**
   * Whether the current load decodes the pictures in the worker and hands
   * them to the deinterlacer. The element then has no video track.
   */
  get softwareDecoding(): boolean {
    return this.#decoding;
  }

  /**
   * The size the picture is shown at, after its sample aspect ratio, or
   * null before the first one. Where the pictures are decoded here this is
   * what `video.videoWidth` and `videoHeight` would say; otherwise it is
   * them.
   */
  get videoSize(): { width: number; height: number } | null {
    if (this.#decoding) return this.#videoSize;
    const { videoWidth: width, videoHeight: height } = this.video;
    return width > 0 && height > 0 ? { width, height } : null;
  }

  /**
   * Whether the picture is being deinterlaced, which is not quite the same as
   * having asked for it: a source that says it is progressive is left alone,
   * and starts being filtered again the moment it says otherwise. Assigning
   * turns it on or off where it stands, so the two can be compared on the
   * frame; a browser that cannot run it stays false.
   */
  get deinterlace(): boolean {
    const deinterlacer = this.#deinterlacer;
    if (!deinterlacer?.running) return false;
    // Decoded pictures are on the deinterlacer's canvas filtered or not, so
    // there it says only that they are shown.
    return (
      !this.#decoding ||
      (deinterlacer.enabled && (deinterlacer.scan?.interlaced ?? true))
    );
  }

  /** Whether deinterlacing was asked for, whatever the source turned out to be. */
  get deinterlaceWanted(): boolean {
    return this.#wanted;
  }

  /**
   * The deinterlacer itself, once there has been one, for the settings that
   * are its own -- the field order, and whether a picture goes up per field
   * or per frame. Null until `deinterlace` has been turned on.
   */
  get deinterlacer(): PlayerDeinterlacer | null {
    return this.#deinterlacer;
  }

  set deinterlace(enabled: boolean) {
    this.#wanted = enabled;
    this.#applyDeinterlace();
  }

  /**
   * Run the filter where it is both wanted and called for.
   *
   * A progressive source has one moment per frame and nothing to rebuild, so
   * filtering it can only soften it. Until the source has said which it is --
   * before the first fragment of a load -- what was asked for is what happens,
   * since an interlaced picture left unfiltered is the more visible mistake of
   * the two.
   */
  #applyDeinterlace(): void {
    if (this.#destroyed) return;
    try {
      // Supply input early so buffered content can be decoded at higher rates when the filter is enabled later.
      // Rendering and supplemental decoding follow enabled; retain only compressed data while stopped.
      if (!this.#deinterlacer && this.#options.deinterlacer) {
        this.#deinterlacer = this.#options.deinterlacer(this.video);
      }
      if (this.#deinterlacer) {
        this.#deinterlacer.videoTimeline = this.#videoTimeline;
        this.#deinterlacer.enabled = this.#wanted;
      }
    } catch (error) {
      // Without it the element shows its own picture, which is worth saying
      // and is not worth failing a load over.
      this.#emit("error", { error: toError(error) });
    }
  }

  #setCodedSize(width: number, height: number, start: number): void {
    if (width <= 0 || height <= 0) return;
    this.#addVideoState({ start, codedSize: { width, height } });
  }

  /** Add source metadata now, but apply it only when its picture is shown. */
  #addScans(scans: TimedScan[]): void {
    for (const { start, interlaced, topFieldFirst } of scans)
      this.#addVideoState({
        start,
        scan: { interlaced, topFieldFirst },
      });
  }

  #addVideoState(change: VideoState): void {
    const previous = this.#videoTimeline.at(-1);
    const state: VideoState = {
      start: change.start,
      codedSize: change.codedSize ?? previous?.codedSize,
      scan: change.scan ?? previous?.scan,
    };
    if (previous?.start === state.start) this.#videoTimeline.pop();
    else if (
      previous?.codedSize?.width === state.codedSize?.width &&
      previous?.codedSize?.height === state.codedSize?.height &&
      previous?.scan?.interlaced === state.scan?.interlaced &&
      previous?.scan?.topFieldFirst === state.scan?.topFieldFirst
    )
      return;
    this.#videoTimeline.push(state);
    if (this.video.buffered.length > 0) {
      const oldest = this.video.buffered.start(0);
      let anchor = 0;
      while (
        anchor + 1 < this.#videoTimeline.length &&
        this.#videoTimeline[anchor + 1]!.start <= oldest
      )
        anchor++;
      if (anchor > 0) this.#videoTimeline.splice(0, anchor);
    }
    if (this.#deinterlacer)
      this.#deinterlacer.videoTimeline = this.#videoTimeline;
  }

  #clearVideoTimeline(): void {
    this.#videoTimeline = [];
    if (this.#deinterlacer) this.#deinterlacer.videoTimeline = [];
  }

  load(url: string | URL): Promise<void> {
    if (this.#destroyed)
      return Promise.reject(new Error("the player has been destroyed"));
    if (
      this.#sinkKind === "worker" &&
      !supportsWorkerMediaSource(this.#options.preferManagedMediaSource)
    ) {
      return Promise.reject(
        new Error("this browser cannot construct a MediaSource in a worker"),
      );
    }
    this.stop();
    return this.#start(String(url), true);
  }

  /**
   * Start a load. `decodable` is false to pass the video through whatever the
   * deinterlacer takes, which is how a stream decode mode cannot play is
   * loaded again.
   */
  #start(url: string, decodable: boolean): Promise<void> {
    const id = this.#generation;
    this.#url = url;
    this.#duration = null;
    this.#placingAt = null;
    this.#startHold = 0;
    // A renderer that failed stays failed; this load gets a new one.
    if (this.#deinterlacer?.decodedVideo?.rendererStatus().state === "failed") {
      this.#deinterlacer.destroy();
      this.#deinterlacer = null;
      this.#fedPictures = false;
    }
    // Nothing is known about this source yet, so it gets whatever was asked
    // for until its first fragment says what it is.
    this.#clearVideoTimeline();
    this.#applyDeinterlace();
    const decodedVideo = this.#deinterlacer?.decodedVideo ?? null;
    this.#decoding =
      decodable &&
      this.#options.softwareDecode !== false &&
      decodedVideo !== null;
    if (!this.#decoding && !this.#options.passthrough) {
      const error = new Error(
        this.#options.softwareDecode === false
          ? "the video cannot be decoded because softwareDecode is false, and passthrough is off"
          : "the video cannot be decoded because no deinterlacer with a decodedVideo input was given, and passthrough is off",
      );
      const promise = new Promise<void>((resolve, reject) => {
        this.#pending = { resolve, reject };
      });
      // Raised once `load` has returned, as every other failure is, so that
      // a listener never runs inside the call that started the load.
      queueMicrotask(() => {
        if (id === this.#generation) this.#fail(error);
      });
      return promise;
    }
    if (!this.#decoding && this.#fedPictures) {
      this.#deinterlacer?.destroy();
      this.#deinterlacer = null;
      this.#fedPictures = false;
      this.#applyDeinterlace();
    }
    this.#videoSize = null;
    this.#loadedAt = now();
    this.#markedAt = this.#loadedAt;
    const worker = this.#ensureWorker();
    const promise = new Promise<void>((resolve, reject) => {
      this.#pending = { resolve, reject };
    });
    this.#setState("loading");
    worker.postMessage({
      type: "load",
      id,
      url,
      wasmUrl:
        this.#options.wasmUrl === undefined
          ? null
          : String(this.#options.wasmUrl),
      recoveryInterval: this.#options.recoveryInterval,
      openGopRecovery: this.#options.openGopRecovery,
      splitFieldSamples: this.#options.splitFieldSamples,
      audioGainSteps: this.#options.audioGainSteps ?? 0,
      surroundAudioGainSteps:
        this.#options.surroundAudioGainSteps ??
        this.#options.audioGainSteps ??
        0,
      video: this.#decoding ? "decode" : "passthrough",
      serviceId: this.#options.serviceId ?? null,
      sink: this.#sinkKind,
      preferManagedMediaSource: this.#options.preferManagedMediaSource ?? false,
      queueHighWaterMark:
        this.#options.queueHighWaterMark ?? DEFAULT_QUEUE_HIGH_WATER_MARK,
      maxAheadSeconds:
        this.#options.maxAheadSeconds ?? DEFAULT_MAX_AHEAD_SECONDS,
      keepBehindSeconds:
        this.#options.keepBehindSeconds ?? DEFAULT_KEEP_BEHIND_SECONDS,
    } satisfies Command);
    this.#startPlayhead();
    if (this.#decoding && decodedVideo) {
      decodedVideo.onrelease = this.#recycle;
      decodedVideo.onrendererstatus = () => {
        if (id === this.#generation) this.#onRendererStatus(decodedVideo);
      };
      try {
        this.#openSound(id);
      } catch (error) {
        // A browser without Web Audio, which decode mode cannot play on.
        queueMicrotask(() => {
          if (id === this.#generation) this.#fail(toError(error));
        });
        return promise;
      }
      // The renderer may have failed already, in starting for this load;
      // that is raised once `load` has returned, as every other failure is.
      queueMicrotask(() => {
        if (id === this.#generation) this.#onRendererStatus(decodedVideo);
      });
      this.#newEpoch();
      this.#beginSoundEpoch(0);
      const port = this.#sound!.workerPort;
      worker.postMessage(
        {
          type: "sound-port",
          id,
          port,
          epoch: this.#epoch,
          at: 0,
        } satisfies Command,
        [port],
      );
      this.#needs = setInterval(this.#postNeed, PICTURE_NEED_INTERVAL_MS);
    }
    return promise;
  }

  /**
   * Decode mode: the AudioWorklet the sound plays through, and the element's
   * media interface answered from here for the length of the load.
   */
  #openSound(id: number): void {
    // At the output device's own rate. A context at any other rate is
    // resampled to the device's inside the browser, and through Chromium's
    // way of doing that the context's time slips by about 10 ms every few
    // seconds -- for 48 kHz on a 44.1 kHz device, every 5 s -- which
    // unsettles the clock of what is heard. The worklet resamples the 48 kHz
    // broadcast sound to the context's rate as it changes its speed anyway.
    this.#context ??= new AudioContext();
    this.#clock ??= new SoundClock(this.#context);
    const sound = new SoundOutput(this.#context, this.#clock, {
      report: (position) => {
        if (id === this.#generation) this.#onSoundReport(position);
      },
      error: (error) => {
        if (id === this.#generation) this.#fail(error);
      },
      frame: (now) => {
        if (id === this.#generation) this.#lockFrame(now);
      },
    });
    const lock = new DisplayLock(
      (ratio) => sound.control({ type: "adjust", ratio }),
      this.#drift,
    );
    const takeover = new MediaTakeover(this.video, {
      play: () => this.#startIfReady(),
      pause: () => {
        this.#startWanted = false;
        sound.control({ type: "pause" });
      },
      seek: (time) => this.#seekDecoded(time),
      rate: (rate) => {
        this.#changeRate(rate);
        this.#postNeed();
      },
      volume: (gain) => sound.control({ type: "volume", gain }),
      heard: () => sound.clock.at(performance.now()),
      resume: () => sound.resume(),
    });
    sound.control({ type: "rate", rate: takeover.rate });
    sound.control({ type: "volume", gain: takeover.gain });
    sound.control({ type: "dual-mono", sub: this.#dualMonoSub });
    takeover.install();
    // `play` and `pause` are the takeover's, fired as its `paused` changes.
    this.#awake = new ScreenAwake();
    this.video.addEventListener("play", this.#onPausedChange);
    this.video.addEventListener("pause", this.#onPausedChange);
    // The animation frames that place a start are the page's.
    document.addEventListener("visibilitychange", this.#onVisibility);
    this.#sound = sound;
    this.#takeover = takeover;
    this.#lock = lock;
    this.#gridStep = null;
  }

  /** Hold the media clock to the display, for the refresh at `now`. */
  #lockFrame(now: number): void {
    const takeover = this.#takeover!;
    // The frames a hidden page is given come from a timer, at no refresh's
    // time, and no picture is shown for them: nothing to hold the sound to.
    if (document.visibilityState !== "hidden")
      this.#lock!.frame({
        now,
        step: this.#gridStep,
        rate: takeover.rate,
        active: takeover.playing,
        avDifference: this.#deinterlacer!.decodedVideo!.avDifference(),
      });
    this.#placeStart();
  }

  /**
   * Start the sound's epoch at media time `at`, held: it plays once both its
   * sound and its first picture are in (`#startIfReady`).
   */
  #beginSoundEpoch(at: number): void {
    this.#startWanted = false;
    this.#epochAt = at;
    this.#soundReady = false;
    this.#pictureReady = false;
    this.#sound!.control({ type: "pause" });
    this.#sound!.control({ type: "epoch", epoch: this.#epoch, at });
  }

  /** The viewer moved the playhead, in decode mode: a new epoch from `time`. */
  #seekDecoded(time: number): void {
    if (this.#state === "idle" || this.#state === "error") return;
    const takeover = this.#takeover!;
    if (takeover.readyState > Ready.Metadata)
      takeover.setReadyState(Ready.Metadata);
    this.#newEpoch();
    this.#beginSoundEpoch(time);
    // After the request of the new epoch, so that the worker has it when it
    // decides whether the units for it are still there.
    this.#worker?.postMessage({
      type: "seek",
      id: this.#generation,
      time,
      epoch: this.#epoch,
    } satisfies Command);
  }

  /**
   * Let the sound play, where the epoch has what it waits for -- its sound,
   * its first pictures, and a renderer that can put them up on time -- and
   * playback is wanted.
   */
  #startIfReady(): void {
    const takeover = this.#takeover;
    if (
      !takeover ||
      !this.#soundReady ||
      !this.#pictureReady ||
      this.#deinterlacer!.decodedVideo!.rendererStatus().state !== "prepared"
    )
      return;
    takeover.seeked();
    takeover.setReadyState(Ready.EnoughData);
    if (!takeover.paused) this.#play();
  }

  /**
   * The renderer is prepared, which a start waits for, or has failed, which
   * ends the load: decoded pictures have nothing else to be shown with.
   */
  #onRendererStatus(decodedVideo: PlayerDecodedVideo): void {
    const status = decodedVideo.rendererStatus();
    if (status.state === "failed")
      this.#fail(
        new Error(`the decoded pictures cannot be shown: ${status.reason}`),
      );
    else this.#startIfReady();
  }

  /**
   * Playback is to start: at the first refresh it can be placed on
   * (`#placeStart`), which every refresh tries until it can.
   */
  #play(): void {
    this.#rateChange = null;
    this.#startWanted = true;
    this.#placeStart();
  }

  /**
   * Tell the worklet to play from a context frame a little ahead, heard at a
   * refresh, and the deinterlacer when that frame will be heard, so that the
   * first picture goes up at that refresh with the sound -- as mpv starts
   * video and audio together after a seek -- rather than once the
   * deinterlacer has seen the clock move, by which time the sound is a
   * reading or two ahead and the pictures in between are passed over. That
   * takes the refresh period and the sound clock's mapping to wall time,
   * which a context that has just started running does not have yet: until
   * then the start waits.
   *
   * A hidden page has no refreshes to place it on, and puts up no pictures
   * to start with: the sound starts at once, and the pictures follow its
   * clock once the page is shown. A start waiting for a refresh when the
   * page is hidden goes then (`#onVisibility`).
   */
  #placeStart(): void {
    if (!this.#startWanted) return;
    const sound = this.#sound!;
    if (document.visibilityState === "hidden") {
      this.#startWanted = false;
      sound.control({ type: "play", at: 0 });
      return;
    }
    const earliest =
      performance.now() +
      (sound.context.outputLatency ?? 0) * 1000 +
      START_MARGIN_MS;
    // A little before the refresh, so that the deinterlacer, whose idea of
    // the refresh wobbles by about as much, takes that refresh and not the
    // next.
    const refresh = this.#lock!.refreshAfter(
      earliest + START_BEFORE_REFRESH_MS,
    );
    const frame = sound.clock.frameAt(refresh - START_BEFORE_REFRESH_MS);
    if (Number.isNaN(frame)) return;
    this.#startWanted = false;
    const at = Math.ceil(frame);
    sound.control({ type: "play", at });
    this.#deinterlacer!.decodedVideo!.startsAt(
      this.#takeover!.currentTime,
      sound.clock.wallOfFrame(at),
    );
  }

  /**
   * A new playback speed. While playing, the deinterlacer counts on at the
   * old one and is told where the new one starts once the worklet reports
   * it: the time stretch takes a new speed at its next frame, up to a frame
   * (20 ms) after the command, which only the worklet knows -- and it reports
   * that before the sound gets to the speaker, which it renders that far
   * ahead.
   */
  #changeRate(rate: number): void {
    this.#sound!.control({ type: "rate", rate });
    this.#rateChange = this.#takeover!.playing ? rate : null;
  }

  /** What the worklet says it is doing, for the element and the start. */
  #onSoundReport(position: SoundPosition): void {
    const takeover = this.#takeover;
    if (!takeover || position.epoch !== this.#epoch) return;
    switch (position.state) {
      case "ready":
        if (this.#soundReady) break;
        this.#soundReady = true;
        this.#startIfReady();
        break;
      case "playing":
        takeover.setReadyState(Ready.EnoughData);
        takeover.soundStarted(position.media);
        if (
          this.#rateChange !== null &&
          Math.abs(position.speed / this.#rateChange - 1) < RATE_MATCH
        ) {
          // Where the new speed starts.
          this.#rateChange = null;
          this.#deinterlacer!.decodedVideo!.startsAt(
            position.media,
            this.#sound!.clock.wallOfFrame(position.frame),
          );
        }
        break;
      case "starved":
        takeover.soundStopped(position.media, "starved");
        takeover.setReadyState(Ready.CurrentData);
        break;
      case "paused":
        takeover.soundStopped(position.media, "paused");
        break;
      case "ended":
        // A seek to the very end has nothing to buffer before it ends.
        if (!this.#soundReady) {
          this.#soundReady = true;
          this.#startIfReady();
        }
        takeover.soundStopped(position.media, "ended");
        break;
      case "buffering":
        break;
    }
  }

  /** Give a picture's buffer back to the worker that made it. */
  #recycle = (data: ArrayBuffer): void => {
    // A detached buffer has nothing left to transfer.
    if (!this.#decoding || data.byteLength === 0) return;
    this.#worker?.postMessage(
      { type: "recycle", id: this.#generation, data } satisfies Command,
      [data],
    );
  };

  /** Forget the pictures held and ask for the ones at the playhead. */
  #newEpoch(): void {
    this.#epoch++;
    this.#deinterlacer?.decodedVideo?.reset();
    this.#postNeed();
  }

  /** Ask for the pictures from the playhead to a little past it. */
  #postNeed = (): void => {
    if (!this.#decoding) return;
    const from = this.video.currentTime;
    const until =
      from + PICTURE_NEED_AHEAD_SECONDS * Math.max(1, this.video.playbackRate);
    this.#worker?.postMessage({
      type: "need",
      id: this.#generation,
      epoch: this.#epoch,
      from,
      until,
    } satisfies Command);
  };

  /** Show a picture of the current run, and hand back one of an older run. */
  #takePicture(epoch: number, picture: DecodedPicture): void {
    const decodedVideo = this.#deinterlacer?.decodedVideo;
    if (epoch !== this.#epoch || !decodedVideo) {
      this.#recycle(picture.data);
      return;
    }
    const size = this.#videoSize;
    if (
      size?.width !== picture.displayWidth ||
      size?.height !== picture.displayHeight
    )
      this.#videoSize = {
        width: picture.displayWidth,
        height: picture.displayHeight,
      };
    this.#fedPictures = true;
    try {
      decodedVideo.push(picture);
    } catch (error) {
      // The deinterlacer released the buffer; the pictures after it go on.
      this.#emit("error", { error: toError(error) });
      return;
    }
    // A field of interlaced video, three for one whose first is repeated;
    // the picture of progressive video.
    const fields = picture.interlaced ? (picture.repeatFirstField ? 3 : 2) : 1;
    this.#gridStep = picture.duration / fields;
    if (
      !this.#pictureReady &&
      // The picture two after the one the start falls in; a millisecond
      // over, for timestamps at the start that are a tick either side.
      picture.timestamp > this.#epochAt + picture.duration + 0.001
    ) {
      this.#pictureReady = true;
      const takeover = this.#takeover!;
      if (takeover.readyState < Ready.CurrentData)
        takeover.setReadyState(Ready.CurrentData);
      this.#startIfReady();
    }
  }

  /** Abandon the current load. The player stays usable. */
  stop(): void {
    const id = this.#generation;
    this.#generation++;
    this.#placingAt = null;
    this.#worker?.postMessage({ type: "stop", id } satisfies Command);
    this.#teardown();
    this.#settle(new Error("the load was stopped"));
    this.#setState("idle");
  }

  /** Stop, and give up the worker. The player cannot be loaded again. */
  destroy(): void {
    if (this.#destroyed) return;
    this.stop();
    this.#destroyed = true;
    this.video.removeEventListener("seeking", this.#onSeeking);
    for (const name of NEED_EVENTS)
      this.video.removeEventListener(name, this.#postNeed);
    for (const name of TIMED_EVENTS)
      this.video.removeEventListener(name, this.#onTimedEvent);
    this.#deinterlacer?.destroy();
    this.#deinterlacer = null;
    this.#worker?.terminate();
    void this.#context?.close();
    this.#context = null;
    this.#clock = null;
    this.#worker = null;
  }

  override addEventListener<K extends keyof Mpeg2TsPlayerEventMap>(
    type: K,
    listener: (event: Mpeg2TsPlayerEventMap[K]) => void,
    options?: boolean | AddEventListenerOptions,
  ): void;
  override addEventListener(
    type: string,
    listener: EventListenerOrEventListenerObject | null,
    options?: boolean | AddEventListenerOptions,
  ): void;
  override addEventListener(
    type: string,
    listener: EventListenerOrEventListenerObject | null,
    options?: boolean | AddEventListenerOptions,
  ): void {
    super.addEventListener(type, listener, options);
  }

  override removeEventListener<K extends keyof Mpeg2TsPlayerEventMap>(
    type: K,
    listener: (event: Mpeg2TsPlayerEventMap[K]) => void,
    options?: boolean | EventListenerOptions,
  ): void;
  override removeEventListener(
    type: string,
    listener: EventListenerOrEventListenerObject | null,
    options?: boolean | EventListenerOptions,
  ): void;
  override removeEventListener(
    type: string,
    listener: EventListenerOrEventListenerObject | null,
    options?: boolean | EventListenerOptions,
  ): void {
    super.removeEventListener(type, listener, options);
  }

  #ensureWorker(): Worker {
    if (!this.#worker) {
      const worker = new Worker(
        this.#options.workerUrl ?? mpeg2TsPlayerWorkerURL,
        {
          type: "module",
        },
      );
      worker.onmessage = this.#onMessage;
      worker.onerror = (event) =>
        this.#fail(new Error(event.message || "the worker failed"));
      this.#worker = worker;
    }
    return this.#worker;
  }

  #onMessage = (event: MessageEvent<Notification>): void => {
    const notification = event.data;
    if (notification.id !== this.#generation) return;
    switch (notification.type) {
      case "handle":
        // A handle is attached the one way it can be, so the `<source>` child
        // #attachManaged uses is not on offer here; what a managed source
        // still needs is the element to have given up remote playback.
        if (notification.managed) this.#disableRemotePlayback();
        // MediaProvider was last widened before MSE in Workers shipped, so it
        // still does not list MediaSourceHandle. This assignment is the entire
        // point of the handle.
        this.video.srcObject = notification.handle as unknown as MediaProvider;
        this.#mark("attached", now());
        break;
      case "open":
        this.#openSink(notification.mimeCodec, notification.data);
        break;
      case "video-config":
        // Decoded pictures carry their own size.
        if (!this.#decoding)
          this.#setCodedSize(
            notification.width,
            notification.height,
            notification.start,
          );
        break;
      case "fragment":
        this.#sink?.push(
          notification.data,
          notification.start,
          notification.randomAccess,
        );
        break;
      case "opened":
        this.#setState("converting");
        this.#settle(null);
        break;
      case "seekable":
        this.#duration = notification.duration;
        this.#sink?.setDuration(notification.duration);
        this.#takeover?.setDuration(notification.duration);
        this.#emit("seekable", { duration: notification.duration });
        break;
      case "buffered":
        this.#takeover?.setBuffered(notification.range);
        break;
      case "reset":
        this.#clearVideoTimeline();
        this.#sink?.reset();
        if (this.#decoding) this.#newEpoch();
        break;
      case "picture":
        this.#takePicture(notification.epoch, notification.picture);
        break;
      case "pictures-end":
        if (this.#decoding && notification.epoch === this.#epoch) {
          this.#deinterlacer?.decodedVideo?.finish();
          // No more pictures of the start are coming.
          if (!this.#pictureReady) {
            this.#pictureReady = true;
            this.#startIfReady();
          }
        }
        break;
      case "no-aac-audio":
        this.#passthroughInstead();
        break;
      case "scans":
        this.#addScans(notification.scans);
        break;
      case "services":
        this.#emit("services", notification.services);
        break;
      case "audio":
        this.#audio = notification.audio;
        this.#emit("audio", notification.audio);
        break;
      case "private_stream_1":
      case "private_stream_2":
        this.#emit(notification.type, notification.stream);
        break;
      case "mark":
        this.#mark(notification.name, notification.at);
        break;
      case "seek":
        this.#placePlayhead(notification.time);
        break;
      case "hold":
        this.#startHold = notification.seconds;
        this.#sink?.holdStart(notification.seconds);
        break;
      case "progress":
        // An input with no length is a live one, with no end to be at.
        if (notification.totalBytes === null)
          this.#takeover?.setDuration(Number.POSITIVE_INFINITY);
        this.#emit("progress", {
          bytesRead: notification.bytesRead,
          totalBytes: notification.totalBytes,
        });
        break;
      case "stats":
        this.#emit("stats", notification.stats);
        break;
      case "blocked":
        this.#setState(notification.blocked ? "buffer-full" : "converting");
        break;
      case "finish":
        this.#drainSink();
        break;
      case "completed":
        this.#setState("completed");
        // Nothing more will be appended, so the buffer cannot fill again and
        // the worker has no further use for the playhead. The page path waits
        // for its own queue to drain instead; see #drainSink.
        if (this.#sinkKind === "worker") this.#stopPlayhead();
        break;
      case "error":
        this.#fail(new Error(notification.message));
        break;
    }
  };

  /** Open a MediaSource here, for browsers that cannot have one in a worker. */
  #openSink(mimeCodec: string, data: ArrayBuffer): void {
    const id = this.#generation;
    // A seek opens the stream again, with the initialization segment of
    // wherever it landed. The MediaSource behind it is the same one: rebuilding
    // it would take the element's playback state with it.
    let sink: MseSink;
    try {
      // Making one is where a browser with no Media Source Extensions at all
      // says so, and the load is what has to hear it.
      sink = this.#sink ?? this.#createSink(id);
      sink.holdStart(this.#startHold);
    } catch (error) {
      this.#fail(toError(error));
      return;
    }
    sink.open(mimeCodec, data).then(
      // The worker is waiting on flow to know the open succeeded. Going
      // through ready() rather than saying true covers the case where the
      // append filled the queue on its own.
      () =>
        sink
          .ready()
          .then(() => this.#report(id, { type: "flow", id, ready: true })),
      (error: unknown) => {
        if (id === this.#generation) this.#fail(toError(error));
      },
    );
  }

  #createSink(id: number): MseSink {
    const sink = new MseSink({
      preferManaged: this.#options.preferManagedMediaSource,
      queueHighWaterMark:
        this.#options.queueHighWaterMark ?? DEFAULT_QUEUE_HIGH_WATER_MARK,
      maxAheadSeconds:
        this.#options.maxAheadSeconds ?? DEFAULT_MAX_AHEAD_SECONDS,
      keepBehindSeconds:
        this.#options.keepBehindSeconds ?? DEFAULT_KEEP_BEHIND_SECONDS,
      seek: (time) => this.#placePlayhead(time),
      onMark: (name) => this.#mark(name, now()),
      onReadyChange: (ready) => this.#report(id, { type: "flow", id, ready }),
      onBlocked: (blocked) => {
        if (id === this.#generation)
          this.#setState(blocked ? "buffer-full" : "converting");
      },
      onError: (error) => {
        if (id === this.#generation) this.#fail(error);
      },
    });
    this.#sink = sink;
    this.#objectUrl = URL.createObjectURL(sink.mediaSource);
    if (sink.managed) this.#attachManaged(this.#objectUrl);
    else this.video.src = this.#objectUrl;
    this.#mark("attached", now());
    if (this.#duration !== null) sink.setDuration(this.#duration);
    return sink;
  }

  /**
   * Put a Managed Media Source on the element, which takes more than a `src`.
   *
   * Safari leaves one closed until the element has given up remote playback --
   * AirPlay has nowhere to send a source the page is feeding, so the two are
   * mutually exclusive -- and until the URL is on a `<source>` child rather
   * than the attribute. Neither is optional: miss one and `sourceopen` never
   * arrives and the load waits for a stream that has not begun.
   */
  #attachManaged(url: string): void {
    this.video.removeAttribute("src");
    this.#disableRemotePlayback();
    const source = document.createElement("source");
    source.type = "video/mp4";
    source.src = url;
    this.video.append(source);
    this.#source = source;
    // A source child is not a src: nothing is loaded until the element is told
    // to look at what it has been given.
    this.video.load();
  }

  /**
   * Rule out AirPlay, which a managed source cannot be sent over and which
   * Safari will not open one until the element has given up. The element
   * belongs to whoever made it, so it is put back on the way out -- unless it
   * was already off, and theirs to keep.
   */
  #disableRemotePlayback(): void {
    if (this.video.disableRemotePlayback) return;
    this.video.disableRemotePlayback = true;
    this.#disabledRemotePlayback = true;
  }

  #drainSink(): void {
    const id = this.#generation;
    const sink = this.#sink;
    if (!sink) return;
    sink.finish().then(
      () => {
        if (id === this.#generation) this.#stopPlayhead();
      },
      (error: unknown) => {
        if (id === this.#generation) this.#fail(toError(error));
      },
    );
  }

  /**
   * Put the playhead forward to where the media begins, for the sink. That is
   * no seek of the viewer's: the pictures sent for the request at the old
   * position begin there, so the run they belong to goes on, and the sound
   * held back for them has not been let into the element any earlier.
   */
  #placePlayhead(time: number): void {
    if (this.video.currentTime >= time) return;
    this.video.currentTime = time;
    // Read back, since the element keeps a time only to its own precision.
    this.#placingAt = this.video.currentTime;
  }

  /**
   * Answer the viewer moving the playhead somewhere the buffer does not reach.
   *
   * The correction #startAtMedia asks for is not the viewer's and stops here.
   * Any other move starts a new run of pictures. Everything inside a buffered
   * range is Media Source Extensions' own affair beyond that. What is left is
   * a real seek: the worker throws the buffer away and reads the input again
   * from where the viewer asked to be.
   */
  #onSeeking = (): void => {
    // Decode mode's seeks come in through the element's own interface.
    if (this.#takeover) return;
    const placed = this.#placingAt === this.video.currentTime;
    this.#placingAt = null;
    if (placed) return;
    if (this.#state === "idle" || this.#state === "error") return;
    // Before the seek below goes out, so that the worker reads the request
    // before it is told to throw the old pictures away.
    if (this.#decoding) this.#newEpoch();
    if (this.#duration === null) return;
    const time = this.video.currentTime;
    if (this.#isBuffered(time)) return;
    this.#setState("seeking");
    this.#clearVideoTimeline();
    // A load that had run to the end stopped reporting the playhead, and the
    // buffer it left behind is about to start filling again.
    this.#startPlayhead();
    this.#worker?.postMessage({
      type: "seek",
      id: this.#generation,
      time,
      epoch: null,
    } satisfies Command);
  };

  #onTimedEvent = (event: Event): void => {
    if (this.#state === "idle") return;
    this.#mark(event.type as TimingMark, now());
    // Decode mode's sound steps over holes itself; see the sound queue.
    if (event.type === "waiting" && !this.#decoding) this.#crossGap();
  };

  /**
   * Move the playhead over a hole in the media, where playback has stopped at
   * one.
   *
   * The conversion leaves the media where the source put it, so a recording
   * joined from two takes has a real gap between them rather than one closed up
   * -- closing it would move everything after it, and the captions, which carry
   * the source's own timestamps, would be out by the length of the gap for the
   * rest of the stream. A browser stops at a gap and waits, so somebody has to
   * step over it, and it is this side: it is the one that knows the playhead.
   *
   * Only where media is already buffered past the hole, which is what
   * distinguishes a hole from the ordinary wait for the converter to catch up.
   *
   * Read from the media element rather than from the sink: what stops playback
   * is the element's own view, which is the tracks' ranges taken together, and
   * it is the one reading available whether the `MediaSource` is here or in the
   * worker.
   */
  #crossGap(): void {
    if (this.video.seeking) return;
    const time = this.video.currentTime;
    const buffered = this.video.buffered;
    let next: number | null = null;
    for (let index = 0; index < buffered.length; index++) {
      const start = buffered.start(index);
      // Inside a range with media still ahead: whatever the wait is, it is not
      // a hole.
      if (
        time >= start - GAP_EPSILON &&
        time < buffered.end(index) - GAP_EPSILON
      )
        return;
      if (start > time + GAP_EPSILON && (next === null || start < next))
        next = start;
    }
    if (next !== null) this.video.currentTime = next;
  }

  /**
   * Report where a step of the load fell on the clock `load()` started.
   *
   * The worker's marks arrive as epoch milliseconds because that is the only
   * reading the two contexts share; what a caller wants is how long it waited,
   * which is measured from here.
   */
  #mark(name: TimingMark, at: number): void {
    if (this.#loadedAt === 0) return;
    const sinceLoad = at - this.#loadedAt;
    // A mark can only be behind the one before it when the two clocks disagree
    // over the last fraction of a millisecond, which is not worth reporting.
    const sincePrevious = Math.max(0, at - this.#markedAt);
    this.#markedAt = Math.max(this.#markedAt, at);
    this.#emit("timing", { name, sinceLoad, sincePrevious });
  }

  #isBuffered(time: number): boolean {
    const buffered = this.video.buffered;
    for (let index = 0; index < buffered.length; index++) {
      if (time >= buffered.start(index) && time < buffered.end(index))
        return true;
    }
    return false;
  }

  /**
   * Tell whoever holds the buffer where playback is, so it can drop what is
   * behind. This cannot ride on `timeupdate`: that event stops firing exactly
   * when playback stalls, which is when eviction matters most.
   */
  #reportPlayhead = (): void => {
    const currentTime = this.video.currentTime;
    // Decode mode's worker drops the units of pictures behind it.
    if (this.#sinkKind === "main" && !this.#decoding)
      this.#sink?.setCurrentTime(currentTime);
    else
      this.#worker?.postMessage({
        type: "time",
        id: this.#generation,
        currentTime,
      });
  };

  #report(id: number, command: Command): void {
    if (id === this.#generation) this.#worker?.postMessage(command);
  }

  #startPlayhead(): void {
    if (this.#playhead !== null) return;
    this.#playhead = setInterval(
      this.#reportPlayhead,
      PLAYHEAD_REPORT_INTERVAL_MS,
    );
  }

  #stopPlayhead(): void {
    if (this.#playhead === null) return;
    clearInterval(this.#playhead);
    this.#playhead = null;
  }

  /**
   * Load the same input again with the video passed through, for a stream
   * that decode mode cannot play, or fail the load where passthrough is off.
   * The load's promise settles as the new one does.
   */
  #passthroughInstead(): void {
    if (!this.#decoding) {
      this.#fail(
        new Error("the worker refused to decode a load it passes through"),
      );
      return;
    }
    if (!this.#options.passthrough) {
      this.#fail(
        new Error(
          "the video cannot be decoded because the stream has no AAC sound, which decoding needs, and passthrough is off",
        ),
      );
      return;
    }
    const pending = this.#pending;
    this.#pending = null;
    this.stop();
    const restarted = this.#start(this.#url, false);
    // A failure raises `error` as well, which is all an unawaited load has.
    restarted.then(pending?.resolve, (error: Error) => pending?.reject(error));
  }

  #teardown(): void {
    this.#stopPlayhead();
    if (this.#needs !== null) clearInterval(this.#needs);
    this.#needs = null;
    const decoded = this.#decoding;
    // Released buffers go nowhere now.
    this.#decoding = false;
    if (decoded) this.#deinterlacer?.decodedVideo?.reset();
    this.#clearVideoTimeline();
    this.#sink?.close();
    this.#sink = null;
    this.#sound?.close();
    this.#sound = null;
    if (this.#lock) this.#drift = this.#lock.drift;
    this.#lock = null;
    // Before the element is reset below, which is its own again by then.
    this.#takeover?.uninstall();
    document.removeEventListener("visibilitychange", this.#onVisibility);
    this.#takeover = null;
    this.video.removeEventListener("play", this.#onPausedChange);
    this.video.removeEventListener("pause", this.#onPausedChange);
    this.#awake?.close();
    this.#awake = null;
    if (this.#objectUrl) URL.revokeObjectURL(this.#objectUrl);
    this.#objectUrl = null;
    this.#source?.remove();
    this.#source = null;
    if (this.#disabledRemotePlayback) {
      this.video.disableRemotePlayback = false;
      this.#disabledRemotePlayback = false;
    }
    this.video.removeAttribute("src");
    this.video.srcObject = null;
    this.video.load();
  }

  /**
   * The load has failed, wherever the failure was noticed: it ends as a
   * stopped one does. The worker stops reading the input, and whatever it
   * sent before it heard of that belongs to no load.
   */
  #fail(error: Error): void {
    const id = this.#generation;
    this.#generation++;
    this.#worker?.postMessage({ type: "stop", id } satisfies Command);
    this.#teardown();
    this.#setState("error");
    this.#settle(error);
    this.#emit("error", { error });
  }

  #settle(error: Error | null): void {
    const pending = this.#pending;
    if (!pending) return;
    this.#pending = null;
    if (error) pending.reject(error);
    else pending.resolve();
  }

  #setState(state: PlayerState): void {
    if (this.#state === state) return;
    this.#state = state;
    this.#emit("statechange", { state });
  }

  #emit<K extends keyof Mpeg2TsPlayerEventMap>(
    type: K,
    detail: Mpeg2TsPlayerEventMap[K]["detail"],
  ): void {
    this.dispatchEvent(new CustomEvent(type, { detail }));
  }
}
