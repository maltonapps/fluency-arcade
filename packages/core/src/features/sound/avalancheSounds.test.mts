/**
 * Unit tests for which sound effects Avalanche run plays, and when.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  initialRace,
  type RaceState,
} from "../../game/minigames/typing-race/race.ts";
import {
  AVALANCHE_RUN_SOUNDS,
  avalancheSounds,
  type AvalancheSoundView,
  avalancheSoundView,
} from "./avalancheSounds.ts";

const view = (over: Partial<AvalancheSoundView> = {}): AvalancheSoundView => ({
  phase: "playing",
  count: 0,
  finished: 0,
  streak: 0,
  checkpoint: 0,
  rumble: null,
  caught: false,
  result: null,
  ...over,
});

/** The sounds as the run goes from `prev` to `prev` with `over` changed. */
const step = (over: Partial<AvalancheSoundView>, prev = view()) =>
  avalancheSounds(prev, { ...prev, ...over });

describe("AVALANCHE_RUN_SOUNDS", () => {
  it("holds every sound a run can play, and no others", () => {
    const counting = view({ phase: "countdown", count: 2 });
    const played = [
      step({ count: 1 }, counting),
      step({ count: 0 }, counting),
      ...[1, 2, 3, 4, 5].map((streak) => step({ finished: 1, streak })),
      step({ finished: 1 }),
      step({ checkpoint: 1 }),
      step({ rumble: 1 }),
      step({ caught: true }),
      step({ phase: "gameOver", result: "win" }),
      step({ phase: "gameOver", result: "lose" }),
    ].flat();

    assert.deepEqual(new Set(AVALANCHE_RUN_SOUNDS), new Set(played));
  });
});

describe("avalancheSounds", () => {
  it("plays nothing on a first view", () => {
    assert.deepEqual(
      avalancheSounds(null, view({ finished: 3, streak: 3 })),
      [],
    );
  });

  it("counts down, then GO with a whoosh as the sledge sets off", () => {
    const counting = view({ phase: "countdown", count: 2 });

    assert.deepEqual(step({ count: 1 }, counting), ["count"]);
    assert.deepEqual(step({ count: 0 }, counting), ["go", "whoosh"]);
  });

  it("blips a word typed right, a step higher for each word of the streak", () => {
    assert.deepEqual(step({ finished: 1, streak: 1 }), ["wordRight1"]);
    assert.deepEqual(
      step({ finished: 4, streak: 3 }, view({ finished: 3, streak: 2 })),
      ["wordRight3"],
    );
  });

  it("plays the streak arpeggio when several words count at once and pass a 5th (#1375)", () => {
    const three = view({ finished: 3, streak: 3 });

    assert.deepEqual(step({ finished: 7, streak: 7 }, three), [
      "wordRight2",
      "streak",
    ]);
    assert.deepEqual(step({ finished: 4, streak: 4 }, three), ["wordRight4"]);
    // Past the 5th already, or a new streak not yet at it.
    assert.deepEqual(
      step({ finished: 9, streak: 8 }, view({ finished: 7, streak: 6 })),
      ["wordRight3"],
    );
    assert.deepEqual(step({ finished: 6, streak: 2 }, three), ["wordRight2"]);
  });

  it("plays the streak arpeggio on its 5th word, and starts the steps again after it", () => {
    const four = view({ finished: 4, streak: 4 });

    assert.deepEqual(step({ finished: 5, streak: 5 }, four), [
      "wordRight5",
      "streak",
    ]);
    assert.deepEqual(
      step({ finished: 6, streak: 6 }, view({ finished: 5, streak: 5 })),
      ["wordRight1"],
    );
    assert.deepEqual(
      step({ finished: 10, streak: 10 }, view({ finished: 9, streak: 9 })),
      ["wordRight5", "streak"],
    );
  });

  it("thuds on a wrong word, not on each key", () => {
    const streaking = view({ finished: 3, streak: 3 });

    assert.deepEqual(step({ finished: 4, streak: 0 }, streaking), ["slip"]);
    assert.deepEqual(step({ count: 0 }, streaking), []);
  });

  it("plays nothing when the words caught after the stop are dropped", () => {
    assert.deepEqual(step({ finished: 2 }, view({ finished: 3 })), []);
  });

  it("sounds the horn at each checkpoint, but not once the wave has caught him", () => {
    assert.deepEqual(step({ checkpoint: 1 }), ["steeper"]);
    assert.deepEqual(step({ checkpoint: 1 }, view({ caught: true })), []);
  });

  it("rumbles as the snow comes close, then once a beat while it stays close", () => {
    assert.deepEqual(step({ rumble: 4 }), ["rumble"]);
    assert.deepEqual(step({ rumble: 4 }, view({ rumble: 4 })), []);
    assert.deepEqual(step({ rumble: 5 }, view({ rumble: 4 })), ["rumble"]);
    assert.deepEqual(step({ rumble: null }, view({ rumble: 4 })), []);
  });

  it("crashes when the wave catches him, then plays the game-over sound", () => {
    assert.deepEqual(step({ caught: true }), ["caught"]);
    assert.deepEqual(
      step({ phase: "gameOver", result: "lose" }, view({ caught: true })),
      ["lose"],
    );
  });
});

describe("avalancheSoundView", () => {
  const word = (right: boolean, endedAt: number) => ({
    word: 0,
    part: 0,
    right,
    endedAt,
  });
  const race = (over: Partial<RaceState> = {}): RaceState => ({
    ...initialRace(),
    phase: "playing",
    startedAt: 1000,
    ...over,
  });
  const chase = { lead: 1, caughtAt: null, checkpoint: 0 };

  it("takes the words counted and the streak from the run", () => {
    const counted = [word(false, 2000), word(true, 3000), word(true, 4000)];
    const v = avalancheSoundView(race({ counted }), chase, 4000);

    assert.equal(v.finished, 3);
    assert.equal(v.streak, 2);
  });

  it("beats the rumble once a second from GO while the snow is close", () => {
    const close = { ...chase, lead: 2 / 6 };

    assert.equal(avalancheSoundView(race(), chase, 4500).rumble, null);
    assert.equal(avalancheSoundView(race(), close, 4500).rumble, 3);
    assert.equal(avalancheSoundView(race(), close, 5100).rumble, 4);
  });

  it("is caught once the wave has caught him, which ends the rumble", () => {
    const caught = { lead: 0, caughtAt: 5000, checkpoint: 0 };
    const v = avalancheSoundView(race(), caught, 5100);

    assert.equal(v.caught, true);
    assert.equal(v.rumble, null);
  });

  it("ends on win for a NEW BEST, otherwise lose", () => {
    assert.equal(avalancheSoundView(race(), chase, 0).result, null);
    assert.equal(
      avalancheSoundView(race({ phase: "gameOver" }), chase, 0).result,
      "lose",
    );
    assert.equal(
      avalancheSoundView(race({ phase: "gameOver", newBest: true }), chase, 0)
        .result,
      "win",
    );
  });
});
