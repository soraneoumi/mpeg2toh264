/**
 * Decode mode's hold on the screen.
 *
 * A media element that plays video keeps the screen on for as long as it
 * plays. In decode mode the element plays nothing itself -- the pictures go
 * to a canvas and the sound to an AudioWorklet -- so the browser sees no
 * video playing, and the system turns the screen off after its idle time
 * while the pictures are still being drawn. The page is then given about
 * half its refreshes, and none for a moment when the screen comes on again,
 * which drops the pictures due meanwhile. So the screen is asked to stay on
 * in the element's stead, for as long as the element is not paused.
 *
 * The browser takes a screen wake lock back when the page is hidden and does
 * not return it when the page shows again, so it is asked for again then. A
 * browser without the API, or one that refuses the request, leaves the screen
 * to the system as before.
 */
export class ScreenAwake {
  #wanted = false;
  #held: WakeLockSentinel | null = null;

  constructor() {
    document.addEventListener("visibilitychange", this.#ask);
  }

  /** Whether the element plays: the screen stays on for as long as it does. */
  set(playing: boolean): void {
    if (playing === this.#wanted) return;
    this.#wanted = playing;
    if (playing) {
      this.#ask();
      return;
    }
    const held = this.#held;
    this.#held = null;
    if (held !== null) void held.release();
  }

  /** Let the screen go, and ask for it no more. */
  close(): void {
    document.removeEventListener("visibilitychange", this.#ask);
    this.set(false);
  }

  #ask = (): void => {
    if (
      !this.#wanted ||
      this.#held !== null ||
      document.visibilityState !== "visible" ||
      !("wakeLock" in navigator)
    )
      return;
    navigator.wakeLock.request("screen").then(
      (sentinel) => {
        // Paused meanwhile, or a request made meanwhile was answered first.
        if (!this.#wanted || this.#held !== null) {
          void sentinel.release();
          return;
        }
        this.#held = sentinel;
        sentinel.addEventListener("release", () => {
          if (this.#held === sentinel) this.#held = null;
        });
      },
      () => {
        // Refused: the page was hidden by then, or may not keep the screen
        // on. The page showing again asks once more.
      },
    );
  };
}
