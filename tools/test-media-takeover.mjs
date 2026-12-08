/**
 * The position decode mode's media element reports, against the real sound
 * clock: a device 100 ms behind what is rendered, the processor's reports
 * made as it renders, and the position read every few milliseconds as the
 * player reads it for the picture requests and the renderer's clock.
 *
 * Only a seek takes the position back. The sound running out and taking up
 * again, a pause, and the clock losing its mapping to real time all leave it
 * where it was heard to be.
 */
import assert from "node:assert/strict";
import { unlink } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

import { build } from "esbuild";

const output = join(tmpdir(), `mpeg2toh264-takeover-test-${process.pid}.mjs`);
await build({
  stdin: {
    contents: `
      export { MediaTakeover } from "./packages/player/src/media-takeover.ts";
      export { SoundClock } from "./packages/player/src/sound/clock.ts";
    `,
    resolveDir: process.cwd(),
    loader: "ts",
  },
  outfile: output,
  bundle: true,
  format: "esm",
  platform: "neutral",
});

const RATE = 48000;
const LATENCY = 0.1;

try {
  const { MediaTakeover, SoundClock } = await import(pathToFileURL(output));

  /** A context whose clock runs with `wall`, an element, and a takeover on them. */
  function rig() {
    const context = {
      state: "running",
      sampleRate: RATE,
      currentTime: 0,
      outputLatency: LATENCY,
    };
    const clock = new SoundClock(context);
    const video = new EventTarget();
    video.playbackRate = 1;
    video.volume = 1;
    video.muted = false;
    let wall = 0;
    const takeover = new MediaTakeover(video, {
      play: () => {},
      pause: () => {},
      seek: () => {},
      rate: () => {},
      volume: () => {},
      heard: () => clock.at(wall),
      resume: async () => true,
    });
    takeover.install();
    takeover.setDuration(600);
    /** Let real time pass to `until` ms, the clock read every 5 ms. */
    const run = (until) => {
      for (; wall < until; wall += 5) {
        context.currentTime = wall / 1000;
        clock.sample(wall);
      }
      wall = until;
      context.currentTime = wall / 1000;
      clock.sample(wall);
    };
    /** The processor's report of what it renders now. */
    const report = (state, media, speed = state === "playing" ? 1 : 0) => {
      const position = {
        type: "position",
        epoch: 1,
        frame: Math.round((wall / 1000) * RATE),
        media,
        speed,
        state,
        queuedUntil: media,
      };
      clock.report(position);
      return position;
    };
    return { context, clock, video, takeover, run, report, now: () => wall };
  }

  /** Read the position every 5 ms up to `until`; the readings. */
  function read(r, until) {
    const readings = [];
    while (r.now() < until) {
      r.run(Math.min(until, r.now() + 5));
      readings.push(r.video.currentTime);
    }
    return readings;
  }

  function assertForward(readings, what) {
    for (let index = 1; index < readings.length; index++)
      assert.ok(
        readings[index] >= readings[index - 1],
        `${what}: back from ${readings[index - 1]} to ${readings[index]}`,
      );
  }

  // The sound runs out for less than the output latency and takes up again.
  // What was rendered before it ran out is heard meanwhile: the position
  // goes on to where the sound stopped, stands there for as long as nothing
  // was rendered, and goes on. Put at once where the sound stopped, it then
  // stepped back by what was still to be heard when the sound took up
  // again, which a worker asked for pictures from there took for a jump
  // back.
  {
    const r = rig();
    r.run(1000);
    r.report("playing", 10);
    r.takeover.soundStarted(10);
    assert.equal(r.video.currentTime, 10, "the start, until it is heard");
    const before = read(r, 2000);
    // Heard 100 ms after it was rendered.
    assert.ok(Math.abs(before.at(-1) - 10.9) < 0.002, `heard ${before.at(-1)}`);
    r.report("starved", 11);
    r.takeover.soundStopped(11, "starved");
    assert.ok(
      Math.abs(r.video.currentTime - 10.9) < 0.002,
      `running out leaves the position where it is heard: ${r.video.currentTime}`,
    );
    const starving = read(r, 2030);
    r.report("playing", 11);
    r.takeover.soundStarted(11);
    const after = read(r, 2400);
    const readings = [...before, ...starving, ...after];
    assertForward(readings, "run out and taken up again");
    for (let index = 1; index < readings.length; index++)
      assert.ok(
        readings[index] - readings[index - 1] < 0.007,
        `no jump: ${readings[index - 1]} to ${readings[index]}`,
      );
    // It stood for the 30 ms nothing was rendered.
    assert.ok(Math.abs(after.at(-1) - 11.27) < 0.002, `ends at ${after.at(-1)}`);
    console.log("ok   the sound running out and taking up again");
  }

  // Run out for longer than the latency: the position reaches where the
  // sound stopped and stands.
  {
    const r = rig();
    r.run(1000);
    r.report("playing", 10);
    r.takeover.soundStarted(10);
    read(r, 2000);
    r.report("starved", 11);
    r.takeover.soundStopped(11, "starved");
    const starving = read(r, 2500);
    assertForward(starving, "run out");
    assert.equal(starving.at(-1), 11, "stands where the sound stopped");
    r.report("playing", 11);
    r.takeover.soundStarted(11);
    const after = read(r, 2800);
    assertForward([...starving, ...after], "taken up again");
    assert.ok(Math.abs(after.at(-1) - 11.2) < 0.002, `ends at ${after.at(-1)}`);
    console.log("ok   run out for longer than the output latency");
  }

  // The clock loses its mapping to real time while the sound plays (the
  // context stops running): the position stands where it was last heard,
  // not back where this run of sound started.
  {
    const r = rig();
    r.run(1000);
    r.report("playing", 10);
    r.takeover.soundStarted(10);
    const before = read(r, 5000);
    r.context.state = "suspended";
    const lost = read(r, 5200);
    assert.equal(lost.at(-1), before.at(-1), "stands without the clock");
    r.context.state = "running";
    const again = read(r, 6000);
    assertForward([...before, ...lost, ...again], "the clock lost and back");
    console.log("ok   the clock losing its mapping");
  }

  // A pause, and playing again before the pause was heard: the position is
  // where the sound stopped, and stays there until the sound passes it.
  {
    const r = rig();
    r.run(1000);
    await r.video.play();
    r.report("playing", 10);
    r.takeover.soundStarted(10);
    read(r, 2000);
    r.video.pause();
    r.report("paused", 11);
    r.takeover.soundStopped(11, "paused");
    assert.equal(r.video.currentTime, 11, "where the sound stopped");
    await r.video.play();
    r.run(2020);
    r.report("playing", 11);
    r.takeover.soundStarted(11);
    const after = read(r, 2400);
    assert.equal(after[0], 11);
    assertForward(after, "playing again");
    assert.ok(Math.abs(after.at(-1) - 11.28) < 0.002, `ends at ${after.at(-1)}`);
    // A seek is what takes it back.
    r.video.currentTime = 3;
    assert.equal(r.video.currentTime, 3);
    r.run(2500);
    assert.equal(r.video.currentTime, 3, "not the old sound's position");
    console.log("ok   pause, play, seek");
  }
  console.log("media takeover tests passed");
} finally {
  await unlink(output).catch(() => {});
}
