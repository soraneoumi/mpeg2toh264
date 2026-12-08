const mt = 33554432;
const gt = 8, Et = 10;
const p = globalThis.ManagedMediaSource;
function y(h = !1) {
  const t = typeof MediaSource > "u" ? null : MediaSource;
  return h && p ? p : t ?? p ?? null;
}
function C(h, t = !1) {
  return y(t)?.isTypeSupported(h) ?? !1;
}
function x(h = !1) {
  return y(h)?.canConstructInDedicatedWorker === !0;
}
function vt() {
  return p !== void 0;
}
function St() {
  return typeof MediaSource > "u" && p !== void 0;
}
class V {
  #e = !0;
  #s = [];
  get open() {
    return this.#e;
  }
  /** Returns whether this changed anything. */
  set(t) {
    return t === this.#e ? !1 : (this.#e = t, t && this.#r(), !0);
  }
  wait() {
    return this.#e ? Promise.resolve() : new Promise((t) => {
      this.#s.push(t);
    });
  }
  /** Let everyone through whatever the state is, for teardown. */
  abandon() {
    this.#r();
  }
  #r() {
    const t = this.#s;
    this.#s = [];
    for (const e of t) e();
  }
}
class H {
  /**
   * Made in the constructor rather than in `open`, because a caller needs
   * something to attach before the codec is known: the worker sends
   * `mediaSource.handle` across the moment a load starts, and `sourceopen`
   * does not fire until the page has put it on the element -- long before the
   * first init fragment.
   */
  mediaSource;
  /**
   * Whether that is a Managed Media Source, which a media element takes in its
   * own way. See the player's `#createSink`.
   */
  managed;
  /** The one the source was made from, and the one that answers for codecs. */
  #e;
  #s;
  #r;
  #t = null;
  /** What the `SourceBuffer` was opened with, or last changed to. */
  #f = "";
  /** A codec to move the `SourceBuffer` to before the next append. */
  #n = null;
  #a = [];
  #g = 0;
  #d = null;
  #u = !1;
  /**
   * Whether a managed source wants data at the moment.
   *
   * True until told otherwise, and always true for an unmanaged source, which
   * takes whatever it is given. A managed one starts out not streaming and
   * asks once it is attached and playing, so waiting for permission before the
   * initialization segment would mean waiting for a player that never starts:
   * this holds the door open until `endstreaming` closes it.
   */
  #o = !0;
  /** The last thing said about there being no room, so it is said once. */
  #c = !1;
  /** Whether everything buffered is waiting to be thrown away; see `reset`. */
  #p = !1;
  /** Which stretch of timeline is being filled. Bumped by every `reset`. */
  #l = 0;
  /** A duration to put on the MediaSource as soon as it will take one. */
  #v = null;
  /** Media times a decoder can start from, in order; see #evict. */
  #S = [];
  /** Whether the playhead has been put where the media starts; see #startAtMedia. */
  #k = !1;
  /** Seconds of media to collect before the first append; see `holdStart`. */
  #i = 0;
  #b = 0;
  #E = !1;
  #M = !1;
  #m = new V();
  #D = [];
  constructor(t) {
    this.#s = t;
    const e = y(t.preferManaged);
    if (!e) throw new Error("this browser has no Media Source Extensions");
    this.#e = e, this.mediaSource = new e(), this.managed = e === p, this.managed && (this.mediaSource.addEventListener(
      "startstreaming",
      this.#y
    ), this.mediaSource.addEventListener("endstreaming", this.#h)), this.#r = new Promise((s) => {
      this.mediaSource.addEventListener(
        "sourceopen",
        () => {
          t.onMark?.("sourceopen"), s();
        },
        { once: !0 }
      );
    });
  }
  ready() {
    return this.#m.wait();
  }
  /**
   * Open the stream, or -- for the initialization segment a seek brings with
   * it -- re-open the one already running.
   */
  async open(t, e) {
    if (!this.#e.isTypeSupported(t))
      throw new Error(`unsupported codec: ${t}`);
    if (await this.#r, !this.#E) {
      if (this.#t)
        t !== this.#f && (this.#n = t);
      else {
        const s = this.mediaSource.addSourceBuffer(t);
        s.mode = "segments", s.addEventListener("updateend", this.#I), s.addEventListener("error", this.#L), this.#t = s, this.#f = t;
      }
      this.#T({ data: e, init: !0 }), this.#P();
    }
  }
  push(t, e, s) {
    this.#E || (s && this.#S.push(e), this.#T({ data: t, init: !1, start: e }));
  }
  /**
   * Keep the first media fragments queued until they span this many seconds,
   * then append them together.
   *
   * Playback begins as soon as anything is buffered. A live stream arrives no
   * faster than it plays, so whatever is buffered at that moment is all the
   * margin playback will ever have. Has no effect once media has been appended.
   */
  holdStart(t) {
    this.#k || (this.#i = t);
  }
  /** Whether the first media is still being collected. Ends the hold when not. */
  #w() {
    if (this.#i === 0) return !1;
    const t = this.#a.filter((s) => !s.init);
    return (t.length > 0 ? t[t.length - 1].start - t[0].start : 0) < this.#i && !this.#M ? !0 : (this.#i = 0, !1);
  }
  /**
   * How long the whole presentation is.
   *
   * Without this the media element has no timeline to offer a viewer: it is
   * what turns `seekable` into the length of the file rather than the length
   * of what has been converted so far.
   */
  setDuration(t) {
    this.#v = t, this.#P();
  }
  /**
   * Throw away everything buffered and everything queued.
   *
   * A seek lands somewhere the buffer does not reach, and what follows it is
   * a different part of the file: keeping the old media would leave the
   * timeline with a hole in the middle and the eviction bookkeeping describing
   * bytes that are no longer there.
   */
  reset() {
    this.#E || (this.#l++, this.#a = [], this.#g = 0, this.#S = [], this.#k = !1, this.#M = !1, this.#u = !1, this.#O(), this.#t && (this.#p = !0), this.#x(!0), this.#R(), this.#N());
  }
  async finish() {
    if (this.#M = !0, this.#E || !this.#t) return;
    const t = this.#l;
    await new Promise((e) => {
      this.#D.push(e), this.#N();
    }), !(this.#E || this.#l !== t) && this.mediaSource.readyState === "open" && this.mediaSource.endOfStream();
  }
  close() {
    this.#E || (this.#E = !0, this.managed && (this.mediaSource.removeEventListener(
      "startstreaming",
      this.#y
    ), this.mediaSource.removeEventListener(
      "endstreaming",
      this.#h
    )), this.#t?.removeEventListener("updateend", this.#I), this.#t?.removeEventListener("error", this.#L), this.#t = null, this.#a = [], this.#g = 0, this.#S = [], this.#m.abandon(), this.#x(!0));
  }
  /** Tell the sink where playback has got to, so it can evict what is behind. */
  setCurrentTime(t) {
    this.#b = t, this.#H(), this.#R(), this.#N();
  }
  #T(t) {
    this.#a.push(t), this.#g += t.data.byteLength, this.#R(), this.#N();
  }
  #N() {
    const t = this.#t;
    if (this.#E || !t || t.updating || this.#d)
      return;
    if (this.#p) {
      this.#d = { type: "clear" };
      try {
        t.remove(0, Number.POSITIVE_INFINITY);
      } catch (s) {
        this.#d = null, this.#p = !1, this.#F(s);
      }
      return;
    }
    if (this.#u) return;
    const e = this.#a[0];
    if (!e) {
      this.#x(!1);
      return;
    }
    if (!(!e.init && this.#w())) {
      if (this.#n !== null) {
        const s = this.#n;
        this.#n = null;
        try {
          t.changeType(s), this.#f = s;
        } catch (i) {
          this.#F(i);
          return;
        }
      }
      this.#d = { type: "append", pending: e, epoch: this.#l };
      try {
        t.appendBuffer(e.data);
      } catch (s) {
        this.#d = null, s instanceof DOMException && s.name === "QuotaExceededError" ? (this.#u = !0, this.#R(), this.#O(), this.#H()) : this.#F(s);
      }
    }
  }
  #I = () => {
    const t = this.#d;
    if (t?.type === "append") {
      if (t.epoch === this.#l && this.#a[0] === t.pending) {
        const e = this.#a.shift();
        this.#g -= e.data.byteLength, e.init || this.#V(e.start);
      }
    } else t?.type === "remove" ? (this.#u = !1, this.#O()) : t?.type === "clear" && (this.#p = !1);
    this.#d = null, this.#P(), this.#H(), this.#R(), this.#N();
  };
  /**
   * The managed source asking for data again, which is the only thing that
   * reopens the door `endstreaming` closed.
   */
  #y = () => {
    this.#o = !0, this.#R(), this.#O();
  };
  /**
   * The managed source saying it has enough.
   *
   * What is already queued still goes in -- it was converted, and a few
   * fragments are cheaper to append than to convert again -- but nothing more
   * is taken until it asks. This is the whole point of the managed source: it
   * knows what the radio and the battery are doing and the page does not.
   */
  #h = () => {
    this.#o = !1, this.#R(), this.#O();
  };
  #L = () => {
    this.#F(new Error("the SourceBuffer rejected what was appended"));
  };
  /**
   * Put the playhead where the media begins, which is not zero.
   *
   * The timeline keeps the distance the transport stream put between the two
   * tracks, so it opens with only the earlier one on it -- audio alone for over
   * 0.7 s where a recording starts mid-GOP, and at least one frame even when
   * they start together, because the muxer needs somewhere to put the first
   * decode time. buffered is the intersection of the two track buffers, so it
   * begins after that, and nothing is ever appended at zero. Chrome moves the
   * playhead into the first buffered range by itself; Firefox waits at zero for
   * data that is not coming.
   *
   * An element given the sound alone, for pictures decoded beside it, buffers
   * from where the sound begins. The pictures begin where the first fragment
   * does, and the playhead goes to the later of the two, where the tracks of
   * muxed media would have both begun.
   */
  #V(t) {
    const e = this.#t?.buffered;
    this.#k || !e || e.length === 0 || (this.#k = !0, this.#s.onMark?.("appended"), this.#s.seek(Math.max(e.start(0), t)));
  }
  /**
   * Put the length of the file on the MediaSource, once it will take one.
   *
   * The setter only exists while the stream is open and nothing is updating,
   * so this runs again after every operation until it finds its moment. A
   * duration shorter than what is already buffered would evict the difference,
   * so what is buffered wins: it is the file speaking for itself.
   */
  #P() {
    const t = this.#v;
    if (t === null || this.#E || this.mediaSource.readyState !== "open" || this.#d || this.#t?.updating) return;
    const e = this.#t?.buffered, s = e && e.length > 0 ? e.end(e.length - 1) : 0;
    this.#v = null;
    try {
      this.mediaSource.duration = Math.max(t, s);
    } catch (i) {
      this.#F(i);
    }
  }
  /**
   * Drop what is behind the playhead, once a browser has said it is out of
   * room.
   *
   * Only some of them say so. Chrome and Safari throw `QuotaExceededError` and
   * hand the decision back; Firefox keeps its own ceiling and evicts by itself,
   * from its own bookkeeping, and does not need help. Removing anyway would
   * only be another chance to remove the wrong thing.
   */
  #H() {
    const t = this.#t;
    if (!this.#u || !t || t.updating || this.#d || this.#p || t.buffered.length === 0) return;
    const e = this.#b - this.#s.keepBehindSeconds;
    let s = 0;
    for (const r of this.#S) {
      if (r > e) break;
      s = r;
    }
    const i = s - 1e-3;
    if (!(i <= 0)) {
      for (; this.#S.length > 0 && this.#S[0] < s; )
        this.#S.shift();
      this.#d = { type: "remove" }, t.remove(0, i);
    }
  }
  /** How far past the playhead the buffer reaches, in seconds. */
  #C() {
    const t = this.#t?.buffered;
    return !t || t.length === 0 ? 0 : t.end(t.length - 1) - this.#b;
  }
  #R() {
    const t = !this.#u && this.#o && this.#C() < this.#s.maxAheadSeconds && this.#g < this.#s.queueHighWaterMark && // The fragment limit would stop the input before a start hold fills.
    (this.#i > 0 || this.#a.length < 2);
    this.#m.set(t) && this.#s.onReadyChange?.(t);
  }
  /**
   * Say whether conversion is waiting on the buffer, whichever of the two
   * reasons it is: no room left, or a managed source that wants nothing for
   * now. Both look the same from where the conversion sits.
   */
  #O() {
    const t = this.#u || !this.#o;
    t !== this.#c && (this.#c = t, this.#s.onBlocked?.(t));
  }
  /** Wake `finish`, either because everything is appended or because we gave up. */
  #x(t) {
    if (!t && (!this.#M || this.#a.length > 0 || this.#d))
      return;
    const e = this.#D;
    this.#D = [];
    for (const s of e) s();
  }
  #F(t) {
    this.#s.onError?.(
      t instanceof Error ? t : new Error(String(t))
    );
  }
}
const B = "" + new URL("assets/worker-CO4tfhli.js", import.meta.url).href, F = 5e-3, v = 5, W = 1 / (4 * v * v), S = 1e-3, k = 2e-3, b = F + k + S, c = 240, G = 30, q = 30, M = 1 / 16, j = 250, z = 2e-6;
class K {
  #e;
  /** Recent refresh times, a ring from `#oldest`, to average the period over. */
  #s = new Float64Array(c);
  #r = 0;
  #t = 0;
  /** The gaps between them, sorted for their median where measured. */
  #f = new Float64Array(c - 1);
  #n = Number.NaN;
  /** Whether the newest refresh time held follows the one before it by a period. */
  #a = !1;
  #g = 0;
  #d = 1;
  #u = Number.NEGATIVE_INFINITY;
  /** How much faster than asked the sound plays at adjust 1, as learnt from the lead. */
  #o;
  /** `drift` is what an earlier lock on the same output device learnt. */
  constructor(t, e = 0) {
    this.#e = t, this.#o = e;
  }
  /** How much faster than asked the output device plays, as learnt so far. */
  get drift() {
    return this.#o;
  }
  /** The speed factor last sent. */
  get adjust() {
    return this.#d;
  }
  /** The refresh period, in ms, or NaN until enough refreshes were seen. */
  get period() {
    return this.#n;
  }
  /**
   * The first refresh at or after `wall` on the grid of those seen, as an
   * animation frame's time. NaN while the grid is not known: before the
   * period is, and after a frame that did not follow the one before it by a
   * period -- the first a page is given as it shows again comes at once, at
   * no refresh's time, and the grid it shows on is where the frames after it
   * fall.
   */
  refreshAfter(t) {
    const e = this.#n;
    if (Number.isNaN(e) || !this.#a) return Number.NaN;
    const s = this.#p(this.#t - 1);
    return s + Math.max(0, Math.ceil((t - s) / e)) * e;
  }
  /** Take one animation frame. */
  frame(t) {
    const { now: e, rate: s, step: i } = t;
    this.#c(e);
    const r = this.#n;
    if (i === null || Number.isNaN(r)) {
      this.#v(e, 1);
      return;
    }
    if (!t.active) return;
    const a = s * r / (i * 1e3), n = a >= 1 ? Math.round(a) : 1 / Math.round(1 / a), o = Math.abs(a / n - 1) <= F ? n * i * 1e3 / (r * s) : 1, d = t.avDifference;
    let l = 0;
    Number.isFinite(d) && (l = Math.min(
      k,
      Math.max(-k, d / v)
    ), this.#o = Math.min(
      S,
      Math.max(-S, this.#o + W * d * r / 1e3)
    ));
    const U = Math.min(
      1 + b,
      Math.max(1 - b, o * (1 - l - this.#o))
    );
    this.#v(e, U);
  }
  /** Add a refresh time, and measure the period where it is due. */
  #c(t) {
    this.#a = this.#t > 0 && Math.abs(t - this.#p(this.#t - 1) - this.#n) <= this.#n * M, this.#t < c ? (this.#s[(this.#r + this.#t) % c] = t, this.#t++) : (this.#s[this.#r] = t, this.#r = (this.#r + 1) % c), this.#g++, this.#t >= G && (Number.isNaN(this.#n) || this.#g >= q) && this.#l();
  }
  /** The `index`th refresh time held, oldest first. */
  #p(t) {
    return this.#s[(this.#r + t) % c];
  }
  /**
   * The mean gap between one refresh and the next: of the gaps held, those
   * within `REGULAR_GAP` of the median one. The others are not two refreshes
   * in a row. A page that was busy missed a refresh or more; and a hidden
   * page is given frames from a timer instead (Firefox: after one, one, two,
   * four, eight seconds and so on), at no refresh's time, as is the first
   * frame after it shows again. Counted as the whole periods nearest to
   * them, those gaps were each out by a part of one, which moved the period
   * measured, and the sound's speed with it, by up to half a percent for the
   * four seconds they stayed in the window after every return to the page.
   */
  #l() {
    const t = this.#t - 1, e = t === this.#f.length ? this.#f : this.#f.subarray(0, t);
    for (let n = 0; n < t; n++)
      e[n] = this.#p(n + 1) - this.#p(n);
    e.sort();
    const s = e[t >> 1], i = s * M;
    let r = 0, a = 0;
    for (let n = 0; n < t; n++) {
      const o = e[n];
      Math.abs(o - s) > i || (r++, a += o);
    }
    this.#n = a / r, this.#g = 0;
  }
  #v(t, e) {
    Math.abs(e - this.#d) < z || e !== 1 && t - this.#u < j || (this.#d = e, this.#u = t, this.#e(e));
  }
}
var u = /* @__PURE__ */ ((h) => (h[h.Nothing = 0] = "Nothing", h[h.Metadata = 1] = "Metadata", h[h.CurrentData = 2] = "CurrentData", h[h.FutureData = 3] = "FutureData", h[h.EnoughData = 4] = "EnoughData", h))(u || {});
const $ = 250, w = 0.25, N = 4;
class g {
  #e;
  constructor(t) {
    this.#e = t;
  }
  get length() {
    return this.#e === null ? 0 : 1;
  }
  start(t) {
    return this.#s(t).start;
  }
  end(t) {
    return this.#s(t).end;
  }
  #s(t) {
    if (t !== 0 || this.#e === null)
      throw new DOMException(
        `index ${t} of ${this.length} ranges`,
        "IndexSizeError"
      );
    return this.#e;
  }
}
const X = [
  "currentTime",
  "paused",
  "play",
  "pause",
  "playbackRate",
  "volume",
  "muted",
  "duration",
  "buffered",
  "seekable",
  "played",
  "readyState",
  "seeking",
  "ended",
  "error"
];
class Q {
  #e;
  #s;
  #r = !1;
  #t = !0;
  #f = !1;
  #n = !1;
  #a = 0;
  #g = !1;
  #d = !1;
  /** A readyState asked for before the duration was known; see `setReadyState`. */
  #u = null;
  /**
   * The position: where a seek, a start or a stop put it, and from there on
   * the latest media time heard while the sound's clock is followed.
   */
  #o = 0;
  /** Whether the sound is playing, as its processor last said. */
  #c = !1;
  /**
   * Whether the position follows what is heard: from the sound starting to
   * a pause, a seek or the end. Running out does not end it. What was
   * rendered before the sound ran out is still on its way to the speaker
   * for the output latency, the clock tells it up to where the sound
   * stopped and stands there, and goes on from there when the sound does.
   */
  #p = !1;
  #l = Number.NaN;
  #v = null;
  #S = null;
  #k;
  #i;
  #b;
  #E = null;
  constructor(t, e) {
    this.#e = t, this.#s = e, this.#k = t.playbackRate, this.#i = t.volume, this.#b = t.muted;
  }
  /** The gain the sound should have now. */
  get gain() {
    return this.#b ? 0 : this.#i;
  }
  get rate() {
    return this.#k;
  }
  get paused() {
    return this.#t;
  }
  /** Whether the sound is playing and playback is wanted. */
  get playing() {
    return this.#c && !this.#t;
  }
  get readyState() {
    return this.#a;
  }
  /**
   * The position the element reports. Only a seek takes it back, as a media
   * element's: the sound's clock is followed forward, and where it tells
   * nothing -- before a start is heard, or with its mapping to real time
   * lost -- or something earlier, the position stands where it was.
   */
  get currentTime() {
    if (this.#p) {
      const t = this.#s.heard();
      t > this.#o && (this.#o = t);
    }
    return this.#o;
  }
  install() {
    if (this.#r) return;
    this.#r = !0;
    const t = this.#e, e = (s, i) => Object.defineProperty(t, s, { configurable: !0, ...i });
    e("currentTime", {
      get: () => this.currentTime,
      set: (s) => this.#M(s)
    }), e("paused", { get: () => this.#t }), e("play", { value: () => this.#m(), writable: !0 }), e("pause", { value: () => this.#D(), writable: !0 }), e("playbackRate", {
      get: () => this.#k,
      set: (s) => this.#w(s)
    }), e("volume", {
      get: () => this.#i,
      set: (s) => this.#T(s, this.#b)
    }), e("muted", {
      get: () => this.#b,
      set: (s) => this.#T(this.#i, !!s)
    }), e("duration", { get: () => this.#l }), e("buffered", { get: () => new g(this.#v) }), e("seekable", { get: () => new g(this.#N()) }), e("played", {
      get: () => new g(
        this.#S === null ? null : { start: this.#S, end: this.currentTime }
      )
    }), e("readyState", { get: () => this.#a }), e("seeking", { get: () => this.#f }), e("ended", { get: () => this.#n }), e("error", { get: () => null });
  }
  /** Give the element its own media interface back, with the volume and speed it has now. */
  uninstall() {
    if (!this.#r) return;
    this.#r = !1, this.#y();
    const t = this.#e;
    for (const e of X) delete t[e];
    this.#e.playbackRate = this.#k, this.#e.volume = this.#i, this.#e.muted = this.#b;
  }
  /** How long the media is; Infinity for a live input, NaN before it is known. */
  setDuration(t) {
    if (Object.is(t, this.#l)) return;
    this.#l = t, this.#h("durationchange");
    const e = this.#u;
    this.#u = null, e !== null && this.setReadyState(e);
  }
  setBuffered(t) {
    this.#v = t, this.#h("progress");
  }
  /**
   * Move readyState, with the events a media element fires on the way up,
   * and `waiting` on the way down while playback is wanted. `loadedmetadata`
   * and `loadeddata` come once a load, as the element's do; the others again
   * after every fall, as after a seek.
   */
  setReadyState(t) {
    if (t >= 1 && Number.isNaN(this.#l)) {
      this.#u = t;
      return;
    }
    this.#u = null;
    const e = this.#a;
    if (t !== e) {
      if (this.#a = t, t < e) {
        t < 3 && e >= 3 && !this.#t && this.#h("waiting");
        return;
      }
      !this.#g && t >= 1 && (this.#g = !0, this.#h("loadedmetadata")), !this.#d && t >= 2 && (this.#d = !0, this.#h("loadeddata")), e < 3 && t >= 3 && this.#h("canplay"), e < 4 && t >= 4 && this.#h("canplaythrough");
    }
  }
  /** A seek's media is in place: `seeked`. */
  seeked() {
    this.#f && (this.#f = !1, this.#h("timeupdate"), this.#h("seeked"));
  }
  /** The sound started playing at media time `media`, or took up again there. */
  soundStarted(t) {
    this.#c || (this.#c = !0, this.#p || (this.#p = !0, this.#o = t), this.#S ??= t, !this.#t && (this.#h("playing"), this.#I()));
  }
  /**
   * The sound stopped at media time `media`: run out (`waiting` follows from
   * the readyState the caller sets), paused, or at the end of the media.
   */
  soundStopped(t, e) {
    this.#c = !1, this.#y(), e !== "starved" && (this.#p = !1, this.#o = t, !(e !== "ended" || this.#n) && (this.#n = !0, this.#h("timeupdate"), this.#t || (this.#t = !0, this.#h("pause")), this.#h("ended")));
  }
  #M(t) {
    if (!Number.isFinite(t))
      throw new TypeError(`currentTime cannot be ${t}`);
    let e = Math.max(0, t);
    Number.isFinite(this.#l) && (e = Math.min(e, this.#l)), this.#c = !1, this.#p = !1, this.#y(), this.#n = !1, this.#f = !0, this.#o = e, this.#h("seeking"), this.#h("timeupdate"), this.#s.seek(e);
  }
  async #m() {
    if (this.#n && this.#M(0), this.#t && (this.#t = !1, this.#h("play"), this.#a < 3 && this.#h("waiting")), !await this.#s.resume())
      throw this.#t || (this.#t = !0, this.#h("pause")), new DOMException(
        "the browser does not let sound start without the viewer's gesture",
        "NotAllowedError"
      );
    this.#t || (this.#s.play(), this.#c && (this.#h("playing"), this.#I()));
  }
  #D() {
    this.#t || (this.#o = this.currentTime, this.#c = !1, this.#p = !1, this.#t = !0, this.#y(), this.#s.pause(), this.#h("timeupdate"), this.#h("pause"));
  }
  #w(t) {
    if (!(t >= w && t <= N))
      throw new DOMException(
        `playbackRate ${t} is outside ${w} to ${N}`,
        "NotSupportedError"
      );
    t !== this.#k && (this.#k = t, this.#s.rate(t), this.#h("ratechange"));
  }
  #T(t, e) {
    if (!(t >= 0 && t <= 1))
      throw new DOMException(
        `volume ${t} is outside 0 to 1`,
        "IndexSizeError"
      );
    t === this.#i && e === this.#b || (this.#i = t, this.#b = e, this.#s.volume(this.gain), this.#h("volumechange"));
  }
  #N() {
    return Number.isFinite(this.#l) ? { start: 0, end: this.#l } : this.#v;
  }
  #I() {
    this.#E === null && (this.#E = setInterval(
      () => this.#h("timeupdate"),
      $
    ));
  }
  #y() {
    this.#E !== null && (clearInterval(this.#E), this.#E = null);
  }
  /** Fire `type` on the element once the code that caused it has run, as a media element does. */
  #h(t) {
    queueMicrotask(() => {
      this.#r && this.#e.dispatchEvent(new Event(t));
    });
  }
}
class Y {
  #e = !1;
  #s = null;
  constructor() {
    document.addEventListener("visibilitychange", this.#r);
  }
  /** Whether the element plays: the screen stays on for as long as it does. */
  set(t) {
    if (t === this.#e) return;
    if (this.#e = t, t) {
      this.#r();
      return;
    }
    const e = this.#s;
    this.#s = null, e !== null && e.release();
  }
  /** Let the screen go, and ask for it no more. */
  close() {
    document.removeEventListener("visibilitychange", this.#r), this.set(!1);
  }
  #r = () => {
    !this.#e || this.#s !== null || document.visibilityState !== "visible" || !("wakeLock" in navigator) || navigator.wakeLock.request("screen").then(
      (t) => {
        if (!this.#e || this.#s !== null) {
          t.release();
          return;
        }
        this.#s = t, t.addEventListener("release", () => {
          this.#s === t && (this.#s = null);
        });
      },
      () => {
      }
    );
  };
}
const J = "" + new URL("assets/processor-oAGv7cof.js", import.meta.url).href, Z = 33, A = 4, T = 0.05, R = 2e-6, _ = 5e-4, tt = 4, et = 20, st = 60, it = 200, rt = 32;
class ht {
  #e;
  #s;
  // The block being collected: when it started and its lowest reading.
  #r = 0;
  #t = 1 / 0;
  #f = 0;
  #n = 0;
  // The mapping: context seconds at wall ms w is #offset + #slope × (w − #at) / 1000.
  #a = !1;
  #g = 0;
  #d = 0;
  #u = 1;
  // Covariance of (offset in ms, slope).
  #o = 0;
  #c = 0;
  #p = 0;
  #l = 0;
  /** Since when the readings have been off the line, or NaN. */
  #v = Number.NaN;
  /** The last `currentTime` read, and the wall time it was first read. */
  #S = Number.NaN;
  #k = 0;
  #i = [];
  constructor(t) {
    this.#e = t, this.#s = t.sampleRate;
  }
  /**
   * Feed every `position` report.
   *
   * Reports are made when the processor renders, which is ahead of the
   * speaker by the output latency and the device buffer, so a report stays
   * needed until the frame being heard has passed its successor's frame. That
   * is pruned by frame, not by count: at a speed change a report can come every
   * quantum, and with an output latency of a Bluetooth device (a few hundred
   * ms) a fixed count would drop the report for the frame still being heard.
   * While the mapping is not known, only the last `REPORTS` are kept.
   */
  report(t) {
    const e = this.#i, s = e.at(-1);
    s !== void 0 && s.epoch !== t.epoch && (e.length = 0), e.push(t);
    const i = this.frameAt(performance.now());
    if (Number.isNaN(i)) {
      e.length > rt && e.shift();
      return;
    }
    let r = 0;
    for (; r + 1 < e.length && e[r + 1].frame <= i; )
      r++;
    r > 0 && e.splice(0, r);
  }
  /**
   * Feed a reading of the context clock. `now` is the `performance.now()` at
   * which it is taken, which is what it defaults to; pass it only if it was
   * read immediately before.
   */
  sample(t = performance.now()) {
    const e = this.#e;
    if (e.state !== "running") {
      this.#M();
      return;
    }
    const s = e.currentTime;
    if (this.#l = e.outputLatency ?? 0, s !== this.#S)
      this.#S = s, this.#k = t;
    else if (t - this.#k > et) return;
    this.#a || (this.#a = !0, this.#g = t, this.#d = s, this.#u = 1, this.#o = 400, this.#c = 0, this.#p = _ * _, this.#r = t, this.#t = 1 / 0);
    const i = (s - this.#E(t)) * 1e3;
    if (i < -30 || i > st) {
      Number.isNaN(this.#v) && (this.#v = t), t - this.#v >= it && (this.#M(), this.sample(t));
      return;
    }
    this.#v = Number.NaN, t - this.#r >= Z && this.#t !== 1 / 0 && (this.#m(this.#f, this.#n), this.#r = t, this.#t = 1 / 0), i < this.#t && (this.#t = i, this.#f = t, this.#n = s);
  }
  /** Media time being heard at wall time `wall`, or NaN when not playing or not yet known. */
  at(t) {
    const e = this.frameAt(t), s = this.#b(e);
    return s === void 0 ? Number.NaN : s.state === "playing" ? s.media + (e - s.frame) * s.speed / this.#s : s.state === "starved" ? s.media : Number.NaN;
  }
  /** The processor's state as last reported; "idle" before the first report. */
  get state() {
    return this.#i.at(-1)?.state ?? "idle";
  }
  /** Wall time at which the device plays context frame `frame` (outputLatency included); NaN until known. */
  wallOfFrame(t) {
    if (!this.#a) return Number.NaN;
    const e = t / this.#s;
    return this.#g + (e - this.#d) * 1e3 / this.#u + this.#l * 1e3;
  }
  /** The context frame being heard at wall time `wall`; NaN until known. */
  frameAt(t) {
    return this.#a ? this.#E(t - this.#l * 1e3) * this.#s : Number.NaN;
  }
  /** The latest report that covers `frame`. */
  #b(t) {
    if (!Number.isNaN(t)) {
      for (let e = this.#i.length - 1; e >= 0; e--)
        if (this.#i[e].frame <= t) return this.#i[e];
    }
  }
  /** Context seconds on the mapping's line at wall ms `wall` (no latency). */
  #E(t) {
    return this.#d + this.#u * (t - this.#g) / 1e3;
  }
  #M() {
    this.#a = !1, this.#v = Number.NaN;
  }
  /** A Kalman step with the block minimum (`wall` ms, `time` s). */
  #m(t, e) {
    const s = t - this.#g, i = Math.abs(s) / 1e3;
    this.#d += this.#u * s / 1e3, this.#g = t;
    const r = this.#o + 2 * s * this.#c + s * s * this.#p, a = this.#c + s * this.#p;
    this.#o = r + T * T * i, this.#c = a, this.#p += R * R * i;
    const n = (e - this.#d) * 1e3, o = this.#o + A * A;
    if (Math.abs(n) > tt * Math.sqrt(o)) return;
    const d = this.#o / o, l = this.#c / o;
    this.#d += d * n / 1e3, this.#u += l * n, this.#p -= l * this.#c, this.#c -= d * this.#c, this.#o -= d * this.#o;
  }
}
const nt = "mpeg2toh264-sound", at = J, ot = 50, D = /* @__PURE__ */ new WeakMap();
function dt(h) {
  let t = D.get(h);
  return t || (t = h.audioWorklet.addModule(at), D.set(h, t)), t;
}
class ut {
  context;
  clock;
  /** The end of the PCM channel that belongs to the decode worker. */
  workerPort;
  #e;
  #s = null;
  /** Commands given before the processor existed, in order. */
  #r = [];
  #t = !1;
  #f;
  #n = 0;
  constructor(t, e, s) {
    this.#e = s, this.context = t, this.clock = e;
    const { port1: i, port2: r } = new MessageChannel();
    this.workerPort = r, this.#f = setInterval(this.#d, ot), this.#n = requestAnimationFrame(this.#u), dt(t).then(
      () => this.#a(i),
      (a) => this.#g(a)
    );
  }
  /** Give the processor a command, now or as soon as it exists. */
  control(t) {
    this.#t || (this.#s ? this.#s.port.postMessage(t) : this.#r.push(t));
  }
  /**
   * Let the context run. A browser that wants a gesture before sound plays
   * keeps it suspended outside one; the answer is whether it runs now.
   */
  async resume() {
    if (this.context.state !== "running")
      try {
        await this.context.resume();
      } catch {
        return !1;
      }
    return this.context.state === "running";
  }
  close() {
    this.#t || (this.#t = !0, clearInterval(this.#f), cancelAnimationFrame(this.#n), this.#s?.port.close(), this.#s?.disconnect(), this.#s = null, this.#r = [], this.workerPort.close());
  }
  #a(t) {
    if (this.#t) {
      t.close();
      return;
    }
    let e;
    try {
      e = new AudioWorkletNode(this.context, nt, {
        numberOfInputs: 0,
        outputChannelCount: [2]
      });
    } catch (s) {
      this.#g(s);
      return;
    }
    e.onprocessorerror = () => this.#g(new Error("the sound processor failed")), e.port.onmessage = (s) => {
      this.clock.report(s.data), this.#e.report(s.data);
    }, e.connect(this.context.destination), e.port.postMessage({ type: "pcm-port", port: t }, [
      t
    ]);
    for (const s of this.#r) e.port.postMessage(s);
    this.#r = [], this.#s = e;
  }
  #g(t) {
    this.#t || this.#e.error(
      t instanceof Error ? t : new Error(String(t))
    );
  }
  #d = () => {
    this.clock.sample();
  };
  #u = (t) => {
    this.clock.sample(), this.#e.frame(t), this.#n = requestAnimationFrame(this.#u);
  };
}
const lt = 40, I = 2, ct = 0.02, ft = B, E = 0.1, L = [
  "loadedmetadata",
  "loadeddata",
  "canplay",
  "playing",
  "waiting"
], P = ["seeked", "play", "ratechange"];
function O(h = !1) {
  return x(h);
}
const pt = 'video/mp4; codecs="mp4v.61"';
function kt(h = !1) {
  return C(pt, h);
}
function f(h) {
  return h instanceof Error ? h : new Error(String(h));
}
function m() {
  return performance.timeOrigin + performance.now();
}
class yt extends EventTarget {
  video;
  #e;
  #s;
  #r = null;
  /** Which load messages belong to. Bumped by every load and every stop. */
  #t = 0;
  #f = "idle";
  /** The sink, when the page owns the MediaSource. */
  #n = null;
  #a = null;
  /** The `<source>` child a Managed Media Source needs; see #attachManaged. */
  #g = null;
  /** Whether remote playback was turned off here, and so is ours to turn back. */
  #d = !1;
  #u = null;
  #o = null;
  /** How long the input is, when it turned out to be one that can be seeked. */
  #c = null;
  /**
   * A start hold the worker asked for. It arrives before the first
   * initialization segment, which is what creates the sink.
   */
  #p = 0;
  /** Source video properties indexed by presentation time. */
  #l = [];
  /** What sound the programme last said it was carrying. See `AudioTracks`. */
  #v = null;
  /** When `load()` was called, as epoch milliseconds; every mark counts from it. */
  #S = 0;
  /** When the last mark was, so each one can say what it cost on its own. */
  #k = 0;
  /** Built the first time deinterlacing is turned on, and kept after that. */
  #i = null;
  /** Whether deinterlacing was asked for. */
  #b = !1;
  #E = !1;
  /** What the current load was asked for, so it can be loaded again. */
  #M = "";
  /** Whether the current load decodes the pictures here. */
  #m = !1;
  /**
   * Whether the deinterlacer has been handed a picture. From then on it
   * shows only the pictures handed to it, so a load that passes the video
   * through needs another one.
   */
  #D = !1;
  /**
   * Which run of pictures is wanted: a seek, or the worker throwing away
   * what it holds, starts another, and pictures of an older one are not
   * shown.
   */
  #w = 0;
  /**
   * Where the sink last put the playhead, until the `seeking` that follows:
   * one that finds the playhead there is that move, not the viewer's.
   */
  #T = null;
  #N = null;
  #I = null;
  /** Decode mode: the sound's way out, and the element's media interface. */
  #y = null;
  #h = null;
  #L = null;
  /** Decode mode: what keeps the screen on while the element plays. */
  #V = null;
  #P = () => this.#V?.set(!this.video.paused);
  /**
   * The output device's drift the last load's lock learnt (see
   * `DisplayLock`), which the next starts from: the device is the context's,
   * which stays.
   */
  #H = 0;
  /**
   * The context and the clock of what it plays, kept from load to load so
   * that the clock's mapping to wall time is settled before a load's first
   * pictures need it.
   */
  #C = null;
  #R = null;
  /** Which dual-mono service was last chosen, which a new load keeps. */
  #O = !1;
  /**
   * The step the pictures change on -- a field, or a frame of progressive
   * video -- in seconds, from the last picture pushed.
   */
  #x = null;
  /**
   * Decode mode: where the current epoch starts, and whether each of the two
   * things playback waits for after a start or a seek is there -- the sound
   * buffered in the worklet, and the pictures of the start in the
   * deinterlacer: the one the start falls in and the one after it, with the
   * picture after that, which the deinterlacer filters the second against.
   * The worklet is told to play only once both are, so that the pictures
   * start with the sound rather than behind it.
   */
  #F = 0;
  #B = !1;
  #W = !1;
  /** Playback was asked to start and waits for a refresh it can be placed on (`#placeStart`). */
  #G = !1;
  /** The page was hidden or shown: see `#placeStart`. */
  #tt = () => this.#Y();
  /** A playback speed asked for while playing that the worklet has not been seen to play at yet. */
  #j = null;
  constructor(t, e = {}) {
    super(), this.video = t, this.#e = e;
    const s = e.mediaSource ?? "auto";
    this.#s = s === "auto" ? O(e.preferManagedMediaSource) ? "worker" : "main" : s, this.video.addEventListener("seeking", this.#ot);
    for (const i of P)
      this.video.addEventListener(i, this.#z);
    for (const i of L)
      this.video.addEventListener(i, this.#dt);
    e.deinterlace && (this.deinterlace = !0);
  }
  get state() {
    return this.#f;
  }
  /**
   * How long the input is, or null while it is a stream that plays as it
   * arrives. The same number reaches the media element as its duration.
   */
  get duration() {
    return this.#c;
  }
  /**
   * What sound the programme is carrying and which of it is being taken, or
   * null before its program map has been read. See `AudioTracks`.
   */
  get audio() {
    return this.#v;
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
  selectAudio(t) {
    this.#r?.postMessage({
      type: "audio",
      id: this.#t,
      pid: t,
      dualMonoSub: null
    });
  }
  /**
   * The same choice inside a dual-mono stream, where the two services are the
   * two channels of one stream rather than two streams.
   *
   * A bilingual broadcast in Japan is carried either way, and which way is not
   * the viewer's business: `audio.dualMono` says which control to offer. This
   * one describes nothing anew, so the change costs no restart point.
   */
  selectDualMono(t) {
    this.#O = t, this.#y?.control({ type: "dual-mono", sub: t }), this.#r?.postMessage({
      type: "audio",
      id: this.#t,
      pid: null,
      dualMonoSub: t
    });
  }
  /** Which side of the wire ended up owning the MediaSource. */
  get mediaSourceOwner() {
    return this.#s;
  }
  /**
   * Whether the current load decodes the pictures in the worker and hands
   * them to the deinterlacer. The element then has no video track.
   */
  get softwareDecoding() {
    return this.#m;
  }
  /**
   * The size the picture is shown at, after its sample aspect ratio, or
   * null before the first one. Where the pictures are decoded here this is
   * what `video.videoWidth` and `videoHeight` would say; otherwise it is
   * them.
   */
  get videoSize() {
    if (this.#m) return this.#I;
    const { videoWidth: t, videoHeight: e } = this.video;
    return t > 0 && e > 0 ? { width: t, height: e } : null;
  }
  /**
   * Whether the picture is being deinterlaced, which is not quite the same as
   * having asked for it: a source that says it is progressive is left alone,
   * and starts being filtered again the moment it says otherwise. Assigning
   * turns it on or off where it stands, so the two can be compared on the
   * frame; a browser that cannot run it stays false.
   */
  get deinterlace() {
    const t = this.#i;
    return t?.running ? !this.#m || t.enabled && (t.scan?.interlaced ?? !0) : !1;
  }
  /** Whether deinterlacing was asked for, whatever the source turned out to be. */
  get deinterlaceWanted() {
    return this.#b;
  }
  /**
   * The deinterlacer itself, once there has been one, for the settings that
   * are its own -- the field order, and whether a picture goes up per field
   * or per frame. Null until `deinterlace` has been turned on.
   */
  get deinterlacer() {
    return this.#i;
  }
  set deinterlace(t) {
    this.#b = t, this.#Q();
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
  #Q() {
    if (!this.#E)
      try {
        !this.#i && this.#e.deinterlacer && (this.#i = this.#e.deinterlacer(this.video)), this.#i && (this.#i.videoTimeline = this.#l, this.#i.enabled = this.#b);
      } catch (t) {
        this.#_("error", { error: f(t) });
      }
  }
  #ft(t, e, s) {
    t <= 0 || e <= 0 || this.#et({ start: s, codedSize: { width: t, height: e } });
  }
  /** Add source metadata now, but apply it only when its picture is shown. */
  #pt(t) {
    for (const { start: e, interlaced: s, topFieldFirst: i } of t)
      this.#et({
        start: e,
        scan: { interlaced: s, topFieldFirst: i }
      });
  }
  #et(t) {
    const e = this.#l.at(-1), s = {
      start: t.start,
      codedSize: t.codedSize ?? e?.codedSize,
      scan: t.scan ?? e?.scan
    };
    if (e?.start === s.start) this.#l.pop();
    else if (e?.codedSize?.width === s.codedSize?.width && e?.codedSize?.height === s.codedSize?.height && e?.scan?.interlaced === s.scan?.interlaced && e?.scan?.topFieldFirst === s.scan?.topFieldFirst)
      return;
    if (this.#l.push(s), this.video.buffered.length > 0) {
      const i = this.video.buffered.start(0);
      let r = 0;
      for (; r + 1 < this.#l.length && this.#l[r + 1].start <= i; )
        r++;
      r > 0 && this.#l.splice(0, r);
    }
    this.#i && (this.#i.videoTimeline = this.#l);
  }
  #$() {
    this.#l = [], this.#i && (this.#i.videoTimeline = []);
  }
  load(t) {
    return this.#E ? Promise.reject(new Error("the player has been destroyed")) : this.#s === "worker" && !O(this.#e.preferManagedMediaSource) ? Promise.reject(
      new Error("this browser cannot construct a MediaSource in a worker")
    ) : (this.stop(), this.#st(String(t), !0));
  }
  /**
   * Start a load. `decodable` is false to pass the video through whatever the
   * deinterlacer takes, which is how a stream decode mode cannot play is
   * loaded again.
   */
  #st(t, e) {
    const s = this.#t;
    this.#M = t, this.#c = null, this.#T = null, this.#p = 0, this.#i?.decodedVideo?.rendererStatus().state === "failed" && (this.#i.destroy(), this.#i = null, this.#D = !1), this.#$(), this.#Q();
    const i = this.#i?.decodedVideo ?? null;
    if (this.#m = e && this.#e.softwareDecode !== !1 && i !== null, !this.#m && !this.#e.passthrough) {
      const n = new Error(
        this.#e.softwareDecode === !1 ? "the video cannot be decoded because softwareDecode is false, and passthrough is off" : "the video cannot be decoded because no deinterlacer with a decodedVideo input was given, and passthrough is off"
      ), o = new Promise((d, l) => {
        this.#o = { resolve: d, reject: l };
      });
      return queueMicrotask(() => {
        s === this.#t && this.#A(n);
      }), o;
    }
    !this.#m && this.#D && (this.#i?.destroy(), this.#i = null, this.#D = !1, this.#Q()), this.#I = null, this.#S = m(), this.#k = this.#S;
    const r = this.#bt(), a = new Promise((n, o) => {
      this.#o = { resolve: n, reject: o };
    });
    if (this.#U("loading"), r.postMessage({
      type: "load",
      id: s,
      url: t,
      wasmUrl: this.#e.wasmUrl === void 0 ? null : String(this.#e.wasmUrl),
      recoveryInterval: this.#e.recoveryInterval,
      openGopRecovery: this.#e.openGopRecovery,
      splitFieldSamples: this.#e.splitFieldSamples,
      audioGainSteps: this.#e.audioGainSteps ?? 0,
      surroundAudioGainSteps: this.#e.surroundAudioGainSteps ?? this.#e.audioGainSteps ?? 0,
      video: this.#m ? "decode" : "passthrough",
      serviceId: this.#e.serviceId ?? null,
      sink: this.#s,
      preferManagedMediaSource: this.#e.preferManagedMediaSource ?? !1,
      queueHighWaterMark: this.#e.queueHighWaterMark ?? 33554432,
      maxAheadSeconds: this.#e.maxAheadSeconds ?? 8,
      keepBehindSeconds: this.#e.keepBehindSeconds ?? 10
    }), this.#lt(), this.#m && i) {
      i.onrelease = this.#ht, i.onrendererstatus = () => {
        s === this.#t && this.#rt(i);
      };
      try {
        this.#mt(s);
      } catch (o) {
        return queueMicrotask(() => {
          s === this.#t && this.#A(f(o));
        }), a;
      }
      queueMicrotask(() => {
        s === this.#t && this.#rt(i);
      }), this.#X(), this.#it(0);
      const n = this.#y.workerPort;
      r.postMessage(
        {
          type: "sound-port",
          id: s,
          port: n,
          epoch: this.#w,
          at: 0
        },
        [n]
      ), this.#N = setInterval(this.#z, 40);
    }
    return a;
  }
  /**
   * Decode mode: the AudioWorklet the sound plays through, and the element's
   * media interface answered from here for the length of the load.
   */
  #mt(t) {
    this.#C ??= new AudioContext(), this.#R ??= new ht(this.#C);
    const e = new ut(this.#C, this.#R, {
      report: (r) => {
        t === this.#t && this.#kt(r);
      },
      error: (r) => {
        t === this.#t && this.#A(r);
      },
      frame: (r) => {
        t === this.#t && this.#gt(r);
      }
    }), s = new K(
      (r) => e.control({ type: "adjust", ratio: r }),
      this.#H
    ), i = new Q(this.video, {
      play: () => this.#q(),
      pause: () => {
        this.#G = !1, e.control({ type: "pause" });
      },
      seek: (r) => this.#Et(r),
      rate: (r) => {
        this.#St(r), this.#z();
      },
      volume: (r) => e.control({ type: "volume", gain: r }),
      heard: () => e.clock.at(performance.now()),
      resume: () => e.resume()
    });
    e.control({ type: "rate", rate: i.rate }), e.control({ type: "volume", gain: i.gain }), e.control({ type: "dual-mono", sub: this.#O }), i.install(), this.#V = new Y(), this.video.addEventListener("play", this.#P), this.video.addEventListener("pause", this.#P), document.addEventListener("visibilitychange", this.#tt), this.#y = e, this.#h = i, this.#L = s, this.#x = null;
  }
  /** Hold the media clock to the display, for the refresh at `now`. */
  #gt(t) {
    const e = this.#h;
    document.visibilityState !== "hidden" && this.#L.frame({
      now: t,
      step: this.#x,
      rate: e.rate,
      active: e.playing,
      avDifference: this.#i.decodedVideo.avDifference()
    }), this.#Y();
  }
  /**
   * Start the sound's epoch at media time `at`, held: it plays once both its
   * sound and its first picture are in (`#startIfReady`).
   */
  #it(t) {
    this.#G = !1, this.#F = t, this.#B = !1, this.#W = !1, this.#y.control({ type: "pause" }), this.#y.control({ type: "epoch", epoch: this.#w, at: t });
  }
  /** The viewer moved the playhead, in decode mode: a new epoch from `time`. */
  #Et(t) {
    if (this.#f === "idle" || this.#f === "error") return;
    const e = this.#h;
    e.readyState > u.Metadata && e.setReadyState(u.Metadata), this.#X(), this.#it(t), this.#r?.postMessage({
      type: "seek",
      id: this.#t,
      time: t,
      epoch: this.#w
    });
  }
  /**
   * Let the sound play, where the epoch has what it waits for -- its sound,
   * its first pictures, and a renderer that can put them up on time -- and
   * playback is wanted.
   */
  #q() {
    const t = this.#h;
    !t || !this.#B || !this.#W || this.#i.decodedVideo.rendererStatus().state !== "prepared" || (t.seeked(), t.setReadyState(u.EnoughData), t.paused || this.#vt());
  }
  /**
   * The renderer is prepared, which a start waits for, or has failed, which
   * ends the load: decoded pictures have nothing else to be shown with.
   */
  #rt(t) {
    const e = t.rendererStatus();
    e.state === "failed" ? this.#A(
      new Error(`the decoded pictures cannot be shown: ${e.reason}`)
    ) : this.#q();
  }
  /**
   * Playback is to start: at the first refresh it can be placed on
   * (`#placeStart`), which every refresh tries until it can.
   */
  #vt() {
    this.#j = null, this.#G = !0, this.#Y();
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
  #Y() {
    if (!this.#G) return;
    const t = this.#y;
    if (document.visibilityState === "hidden") {
      this.#G = !1, t.control({ type: "play", at: 0 });
      return;
    }
    const e = performance.now() + (t.context.outputLatency ?? 0) * 1e3 + lt, s = this.#L.refreshAfter(
      e + I
    ), i = t.clock.frameAt(s - I);
    if (Number.isNaN(i)) return;
    this.#G = !1;
    const r = Math.ceil(i);
    t.control({ type: "play", at: r }), this.#i.decodedVideo.startsAt(
      this.#h.currentTime,
      t.clock.wallOfFrame(r)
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
  #St(t) {
    this.#y.control({ type: "rate", rate: t }), this.#j = this.#h.playing ? t : null;
  }
  /** What the worklet says it is doing, for the element and the start. */
  #kt(t) {
    const e = this.#h;
    if (!(!e || t.epoch !== this.#w))
      switch (t.state) {
        case "ready":
          if (this.#B) break;
          this.#B = !0, this.#q();
          break;
        case "playing":
          e.setReadyState(u.EnoughData), e.soundStarted(t.media), this.#j !== null && Math.abs(t.speed / this.#j - 1) < ct && (this.#j = null, this.#i.decodedVideo.startsAt(
            t.media,
            this.#y.clock.wallOfFrame(t.frame)
          ));
          break;
        case "starved":
          e.soundStopped(t.media, "starved"), e.setReadyState(u.CurrentData);
          break;
        case "paused":
          e.soundStopped(t.media, "paused");
          break;
        case "ended":
          this.#B || (this.#B = !0, this.#q()), e.soundStopped(t.media, "ended");
          break;
      }
  }
  /** Give a picture's buffer back to the worker that made it. */
  #ht = (t) => {
    !this.#m || t.byteLength === 0 || this.#r?.postMessage(
      { type: "recycle", id: this.#t, data: t },
      [t]
    );
  };
  /** Forget the pictures held and ask for the ones at the playhead. */
  #X() {
    this.#w++, this.#i?.decodedVideo?.reset(), this.#z();
  }
  /** Ask for the pictures from the playhead to a little past it. */
  #z = () => {
    if (!this.#m) return;
    const t = this.video.currentTime, e = t + 0.3 * Math.max(1, this.video.playbackRate);
    this.#r?.postMessage({
      type: "need",
      id: this.#t,
      epoch: this.#w,
      from: t,
      until: e
    });
  };
  /** Show a picture of the current run, and hand back one of an older run. */
  #yt(t, e) {
    const s = this.#i?.decodedVideo;
    if (t !== this.#w || !s) {
      this.#ht(e.data);
      return;
    }
    const i = this.#I;
    (i?.width !== e.displayWidth || i?.height !== e.displayHeight) && (this.#I = {
      width: e.displayWidth,
      height: e.displayHeight
    }), this.#D = !0;
    try {
      s.push(e);
    } catch (a) {
      this.#_("error", { error: f(a) });
      return;
    }
    const r = e.interlaced ? e.repeatFirstField ? 3 : 2 : 1;
    if (this.#x = e.duration / r, !this.#W && // The picture two after the one the start falls in; a millisecond
    // over, for timestamps at the start that are a tick either side.
    e.timestamp > this.#F + e.duration + 1e-3) {
      this.#W = !0;
      const a = this.#h;
      a.readyState < u.CurrentData && a.setReadyState(u.CurrentData), this.#q();
    }
  }
  /** Abandon the current load. The player stays usable. */
  stop() {
    const t = this.#t;
    this.#t++, this.#T = null, this.#r?.postMessage({ type: "stop", id: t }), this.#ct(), this.#Z(new Error("the load was stopped")), this.#U("idle");
  }
  /** Stop, and give up the worker. The player cannot be loaded again. */
  destroy() {
    if (!this.#E) {
      this.stop(), this.#E = !0, this.video.removeEventListener("seeking", this.#ot);
      for (const t of P)
        this.video.removeEventListener(t, this.#z);
      for (const t of L)
        this.video.removeEventListener(t, this.#dt);
      this.#i?.destroy(), this.#i = null, this.#r?.terminate(), this.#C?.close(), this.#C = null, this.#R = null, this.#r = null;
    }
  }
  addEventListener(t, e, s) {
    super.addEventListener(t, e, s);
  }
  removeEventListener(t, e, s) {
    super.removeEventListener(t, e, s);
  }
  #bt() {
    if (!this.#r) {
      const t = new Worker(
        this.#e.workerUrl ?? ft,
        {
          type: "module"
        }
      );
      t.onmessage = this.#Mt, t.onerror = (e) => this.#A(new Error(e.message || "the worker failed")), this.#r = t;
    }
    return this.#r;
  }
  #Mt = (t) => {
    const e = t.data;
    if (e.id === this.#t)
      switch (e.type) {
        case "handle":
          e.managed && this.#nt(), this.video.srcObject = e.handle, this.#K("attached", m());
          break;
        case "open":
          this.#wt(e.mimeCodec, e.data);
          break;
        case "video-config":
          this.#m || this.#ft(
            e.width,
            e.height,
            e.start
          );
          break;
        case "fragment":
          this.#n?.push(
            e.data,
            e.start,
            e.randomAccess
          );
          break;
        case "opened":
          this.#U("converting"), this.#Z(null);
          break;
        case "seekable":
          this.#c = e.duration, this.#n?.setDuration(e.duration), this.#h?.setDuration(e.duration), this.#_("seekable", { duration: e.duration });
          break;
        case "buffered":
          this.#h?.setBuffered(e.range);
          break;
        case "reset":
          this.#$(), this.#n?.reset(), this.#m && this.#X();
          break;
        case "picture":
          this.#yt(e.epoch, e.picture);
          break;
        case "pictures-end":
          this.#m && e.epoch === this.#w && (this.#i?.decodedVideo?.finish(), this.#W || (this.#W = !0, this.#q()));
          break;
        case "no-aac-audio":
          this.#It();
          break;
        case "scans":
          this.#pt(e.scans);
          break;
        case "services":
          this.#_("services", e.services);
          break;
        case "audio":
          this.#v = e.audio, this.#_("audio", e.audio);
          break;
        case "private_stream_1":
        case "private_stream_2":
          this.#_(e.type, e.stream);
          break;
        case "mark":
          this.#K(e.name, e.at);
          break;
        case "seek":
          this.#at(e.time);
          break;
        case "hold":
          this.#p = e.seconds, this.#n?.holdStart(e.seconds);
          break;
        case "progress":
          e.totalBytes === null && this.#h?.setDuration(Number.POSITIVE_INFINITY), this.#_("progress", {
            bytesRead: e.bytesRead,
            totalBytes: e.totalBytes
          });
          break;
        case "stats":
          this.#_("stats", e.stats);
          break;
        case "blocked":
          this.#U(e.blocked ? "buffer-full" : "converting");
          break;
        case "finish":
          this.#Tt();
          break;
        case "completed":
          this.#U("completed"), this.#s === "worker" && this.#J();
          break;
        case "error":
          this.#A(new Error(e.message));
          break;
      }
  };
  /** Open a MediaSource here, for browsers that cannot have one in a worker. */
  #wt(t, e) {
    const s = this.#t;
    let i;
    try {
      i = this.#n ?? this.#Nt(s), i.holdStart(this.#p);
    } catch (r) {
      this.#A(f(r));
      return;
    }
    i.open(t, e).then(
      // The worker is waiting on flow to know the open succeeded. Going
      // through ready() rather than saying true covers the case where the
      // append filled the queue on its own.
      () => i.ready().then(() => this.#ut(s, { type: "flow", id: s, ready: !0 })),
      (r) => {
        s === this.#t && this.#A(f(r));
      }
    );
  }
  #Nt(t) {
    const e = new H({
      preferManaged: this.#e.preferManagedMediaSource,
      queueHighWaterMark: this.#e.queueHighWaterMark ?? 33554432,
      maxAheadSeconds: this.#e.maxAheadSeconds ?? 8,
      keepBehindSeconds: this.#e.keepBehindSeconds ?? 10,
      seek: (s) => this.#at(s),
      onMark: (s) => this.#K(s, m()),
      onReadyChange: (s) => this.#ut(t, { type: "flow", id: t, ready: s }),
      onBlocked: (s) => {
        t === this.#t && this.#U(s ? "buffer-full" : "converting");
      },
      onError: (s) => {
        t === this.#t && this.#A(s);
      }
    });
    return this.#n = e, this.#a = URL.createObjectURL(e.mediaSource), e.managed ? this.#At(this.#a) : this.video.src = this.#a, this.#K("attached", m()), this.#c !== null && e.setDuration(this.#c), e;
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
  #At(t) {
    this.video.removeAttribute("src"), this.#nt();
    const e = document.createElement("source");
    e.type = "video/mp4", e.src = t, this.video.append(e), this.#g = e, this.video.load();
  }
  /**
   * Rule out AirPlay, which a managed source cannot be sent over and which
   * Safari will not open one until the element has given up. The element
   * belongs to whoever made it, so it is put back on the way out -- unless it
   * was already off, and theirs to keep.
   */
  #nt() {
    this.video.disableRemotePlayback || (this.video.disableRemotePlayback = !0, this.#d = !0);
  }
  #Tt() {
    const t = this.#t, e = this.#n;
    e && e.finish().then(
      () => {
        t === this.#t && this.#J();
      },
      (s) => {
        t === this.#t && this.#A(f(s));
      }
    );
  }
  /**
   * Put the playhead forward to where the media begins, for the sink. That is
   * no seek of the viewer's: the pictures sent for the request at the old
   * position begin there, so the run they belong to goes on, and the sound
   * held back for them has not been let into the element any earlier.
   */
  #at(t) {
    this.video.currentTime >= t || (this.video.currentTime = t, this.#T = this.video.currentTime);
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
  #ot = () => {
    if (this.#h) return;
    const t = this.#T === this.video.currentTime;
    if (this.#T = null, t || this.#f === "idle" || this.#f === "error" || (this.#m && this.#X(), this.#c === null)) return;
    const e = this.video.currentTime;
    this.#_t(e) || (this.#U("seeking"), this.#$(), this.#lt(), this.#r?.postMessage({
      type: "seek",
      id: this.#t,
      time: e,
      epoch: null
    }));
  };
  #dt = (t) => {
    this.#f !== "idle" && (this.#K(t.type, m()), t.type === "waiting" && !this.#m && this.#Rt());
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
  #Rt() {
    if (this.video.seeking) return;
    const t = this.video.currentTime, e = this.video.buffered;
    let s = null;
    for (let i = 0; i < e.length; i++) {
      const r = e.start(i);
      if (t >= r - E && t < e.end(i) - E)
        return;
      r > t + E && (s === null || r < s) && (s = r);
    }
    s !== null && (this.video.currentTime = s);
  }
  /**
   * Report where a step of the load fell on the clock `load()` started.
   *
   * The worker's marks arrive as epoch milliseconds because that is the only
   * reading the two contexts share; what a caller wants is how long it waited,
   * which is measured from here.
   */
  #K(t, e) {
    if (this.#S === 0) return;
    const s = e - this.#S, i = Math.max(0, e - this.#k);
    this.#k = Math.max(this.#k, e), this.#_("timing", { name: t, sinceLoad: s, sincePrevious: i });
  }
  #_t(t) {
    const e = this.video.buffered;
    for (let s = 0; s < e.length; s++)
      if (t >= e.start(s) && t < e.end(s))
        return !0;
    return !1;
  }
  /**
   * Tell whoever holds the buffer where playback is, so it can drop what is
   * behind. This cannot ride on `timeupdate`: that event stops firing exactly
   * when playback stalls, which is when eviction matters most.
   */
  #Dt = () => {
    const t = this.video.currentTime;
    this.#s === "main" && !this.#m ? this.#n?.setCurrentTime(t) : this.#r?.postMessage({
      type: "time",
      id: this.#t,
      currentTime: t
    });
  };
  #ut(t, e) {
    t === this.#t && this.#r?.postMessage(e);
  }
  #lt() {
    this.#u === null && (this.#u = setInterval(
      this.#Dt,
      200
    ));
  }
  #J() {
    this.#u !== null && (clearInterval(this.#u), this.#u = null);
  }
  /**
   * Load the same input again with the video passed through, for a stream
   * that decode mode cannot play, or fail the load where passthrough is off.
   * The load's promise settles as the new one does.
   */
  #It() {
    if (!this.#m) {
      this.#A(
        new Error("the worker refused to decode a load it passes through")
      );
      return;
    }
    if (!this.#e.passthrough) {
      this.#A(
        new Error(
          "the video cannot be decoded because the stream has no AAC sound, which decoding needs, and passthrough is off"
        )
      );
      return;
    }
    const t = this.#o;
    this.#o = null, this.stop(), this.#st(this.#M, !1).then(t?.resolve, (s) => t?.reject(s));
  }
  #ct() {
    this.#J(), this.#N !== null && clearInterval(this.#N), this.#N = null;
    const t = this.#m;
    this.#m = !1, t && this.#i?.decodedVideo?.reset(), this.#$(), this.#n?.close(), this.#n = null, this.#y?.close(), this.#y = null, this.#L && (this.#H = this.#L.drift), this.#L = null, this.#h?.uninstall(), document.removeEventListener("visibilitychange", this.#tt), this.#h = null, this.video.removeEventListener("play", this.#P), this.video.removeEventListener("pause", this.#P), this.#V?.close(), this.#V = null, this.#a && URL.revokeObjectURL(this.#a), this.#a = null, this.#g?.remove(), this.#g = null, this.#d && (this.video.disableRemotePlayback = !1, this.#d = !1), this.video.removeAttribute("src"), this.video.srcObject = null, this.video.load();
  }
  /**
   * The load has failed, wherever the failure was noticed: it ends as a
   * stopped one does. The worker stops reading the input, and whatever it
   * sent before it heard of that belongs to no load.
   */
  #A(t) {
    const e = this.#t;
    this.#t++, this.#r?.postMessage({ type: "stop", id: e }), this.#ct(), this.#U("error"), this.#Z(t), this.#_("error", { error: t });
  }
  #Z(t) {
    const e = this.#o;
    e && (this.#o = null, t ? e.reject(t) : e.resolve());
  }
  #U(t) {
    this.#f !== t && (this.#f = t, this.#_("statechange", { state: t }));
  }
  #_(t, e) {
    this.dispatchEvent(new CustomEvent(t, { detail: e }));
  }
}
export {
  Et as DEFAULT_KEEP_BEHIND_SECONDS,
  gt as DEFAULT_MAX_AHEAD_SECONDS,
  mt as DEFAULT_QUEUE_HIGH_WATER_MARK,
  yt as Mpeg2TsPlayer,
  St as requiresManagedMediaSource,
  vt as supportsManagedMediaSource,
  kt as supportsPassthrough,
  O as supportsWorkerMediaSource
};
//# sourceMappingURL=index.js.map
