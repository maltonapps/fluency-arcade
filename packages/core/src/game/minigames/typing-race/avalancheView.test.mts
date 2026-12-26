/**
 * Unit tests for what Avalanche run's scene shows at a moment: the chase,
 * Stik's pose, STEEPER!, CAUGHT!, the lead meter, the snow close, the +1,
 * the streak chip and GO's puff. A guest's run at NORMAL: the wave gains 15
 * words a minute, a fifth more from 20 s, so with nothing typed it catches
 * Stik's 6-word lead 23.3 s after GO.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { avalancheView } from "./avalancheView.ts";
import { initialRace, raceReducer, type RaceState } from "./race.ts";

/** A run that started at 0, with words counted right or wrong at these times. */
const playing = (
  words: { right: boolean; endedAt: number }[] = [],
  more: Partial<RaceState> = {},
): RaceState => ({
  ...initialRace(),
  phase: "playing",
  counted: words.map((w, word) => ({ ...w, word, part: 0 })),
  ...more,
});

const view = (state: RaceState, now: number) =>
  avalancheView(state, "normal", now);

describe("avalancheView", () => {
  it("holds the chase at its start before GO, with nothing over the scene", () => {
    const v = view({ ...initialRace(), phase: "countdown" }, 5_000);

    assert.deepEqual(v, {
      chase: { lead: 1, caughtAt: null, checkpoint: 0 },
      pose: "ride",
      steeper: 0,
      popped: false,
      pips: 6,
      danger: false,
      word: null,
      streak: 0,
      puff: false,
    });
  });

  it("kicks up GO's puff for the run's first 600 ms", () => {
    assert.equal(view(playing(), 100).puff, true);
    assert.equal(view(playing(), 600).puff, false);
  });

  it("pops +1 over a word typed right for 700 ms, Stik cheering for 500", () => {
    const state = playing([{ right: true, endedAt: 1_000 }]);

    assert.deepEqual(view(state, 1_400).word, { key: 1, right: true });
    assert.equal(view(state, 1_400).pose, "cheer");
    assert.equal(view(state, 1_600).pose, "ride");
    assert.equal(view(state, 1_700).word, null);
  });

  it("marks a wrong word, and Stik stumbles over it", () => {
    const state = playing([{ right: false, endedAt: 1_000 }]);

    assert.deepEqual(view(state, 1_200).word, { key: 1, right: false });
    assert.equal(view(state, 1_200).pose, "stumble");
  });

  it("pulls Stik ahead within a sentence written without spaces (#1375)", () => {
    const tiles = ["今日", "は", "何曜日", "ですか。"];
    const start = playing([], {
      words: [{ text: tiles.join(""), parts: tiles, piece: 0 }],
    });
    const typed = (value: string, at: number, state: RaceState) =>
      raceReducer(state, { type: "input", value, composing: "", at });
    const one = typed("今日", 8_000, start);
    const two = typed("今日は", 8_400, one);

    // 8 s at 15 words a minute gains 2 words; each word typed wins one back.
    assert.equal(view(start, 8_000).chase.lead, 4 / 6);
    assert.equal(view(one, 8_000).chase.lead, 5 / 6);
    assert.deepEqual(view(one, 8_100).word, { key: 1, right: true });
    assert.equal(view(one, 8_100).pose, "cheer");
    assert.deepEqual(view(two, 8_400).word, { key: 2, right: true });
    assert.equal(view(two, 8_400).pips, 6);
  });

  it("shows the snow close at two pips or fewer", () => {
    // 16.5 s gains 4.1 words of 6: under two left.
    const v = view(playing(), 16_500);

    assert.equal(v.pips, 2);
    assert.equal(v.danger, true);
    assert.equal(view(playing(), 15_000).danger, false);
  });

  it("pops CAUGHT! once the wave reaches Stik, who tumbles", () => {
    const v = view(playing(), 23_400);

    assert.equal(Math.round(v.chase.caughtAt ?? 0), 23_333);
    assert.equal(v.popped, true);
    assert.equal(v.pose, "tumble");
    assert.equal(v.danger, false);
    assert.equal(v.pips, 0);
  });

  it("shows STEEPER! for 1.5 s from each checkpoint", () => {
    // A word right every 5 s keeps Stik just ahead past 20 s.
    const state = playing([
      { right: true, endedAt: 5_000 },
      { right: true, endedAt: 10_000 },
      { right: true, endedAt: 15_000 },
    ]);

    assert.equal(view(state, 19_900).steeper, 0);
    assert.equal(view(state, 20_100).steeper, 1);
    assert.equal(view(state, 21_500).steeper, 0);
  });

  it("puts the streak chip up for 1.5 s from the fifth word right in a row", () => {
    const five = [1, 2, 3, 4, 5].map((i) => ({
      right: true,
      endedAt: i * 200,
    }));

    assert.equal(view(playing(five.slice(0, 4)), 900).streak, 0);
    assert.equal(view(playing(five), 1_100).streak, 5);
    assert.equal(view(playing(five), 2_500).streak, 0);
  });

  it("stands at the run's stop at game over, with nothing moving over it", () => {
    const over = playing([], { phase: "gameOver", stoppedAt: 23_334 });
    const v = view(over, 60_000);

    assert.equal(Math.round(v.chase.caughtAt ?? 0), 23_333);
    assert.equal(v.pose, "ride");
    assert.equal(v.popped, false);
  });
});
