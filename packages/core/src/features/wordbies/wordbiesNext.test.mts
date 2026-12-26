/**
 * Unit tests for when a Wordbies run next changes what it draws
 * (`nextVisibleAt`), so a device's run clock renders only then (#1116).
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { WORDBIES } from "../../config/game.ts";
import type { Round } from "../../game/types.ts";
import {
  initialWordbies,
  type WordbiesAction,
  wordbiesReducer,
} from "./wordbies.ts";
import { wordbiesMode } from "./wordbiesMode.ts";
import { nextVisibleAt } from "./wordbiesNext.ts";

const round = (id: string, answer = `${id}!`): Round => ({
  itemId: id,
  promptId: id,
  promptKind: "toTarget",
  tier: 1,
  prompt: { text: id, lang: "en", dir: "ltr" },
  accepted: [answer],
  reveal: { text: answer, lang: "ko", dir: "ltr" },
  answerLang: { code: "ko", dir: "ltr", script: "hangul", name: "Korean" },
});

/** Wave 1's walk and spawn gap on NORMAL with TYPE. */
const { walkMs: WALK, spawnGapMs: GAP } = WORDBIES;

const play = (...actions: WordbiesAction[]) =>
  actions.reduce(
    wordbiesReducer,
    // In the countdown, where GO can start the run.
    wordbiesReducer(initialWordbies(), {
      type: "countdown",
      mode: wordbiesMode("normal"),
    }),
  );

describe("nextVisibleAt", () => {
  it("has nothing due before the run plays", () => {
    assert.equal(nextVisibleAt(initialWordbies()), Infinity);
  });

  it("is the first Wordbie's set-off at GO", () => {
    assert.equal(nextVisibleAt(play({ type: "start", at: 100 })), 100);
  });

  it("waits a spawn gap after the last Wordbie set off", () => {
    const state = play(
      { type: "start", at: 0 },
      { type: "spawn", round: round("a"), at: 0 },
    );

    assert.equal(nextVisibleAt(state), GAP);
  });

  it("waits for the last Wordbie to walk clear of the scene's edge", () => {
    const state = play(
      { type: "start", at: 0 },
      { type: "spawn", round: round("a"), at: 0 },
    );

    assert.equal(
      nextVisibleAt({ ...state, room: { gapShare: 0.5, tagShare: 0.1 } }),
      WALK / 2,
    );
  });

  it("is a Wordbie's arrival at Stik once its wave has sent them all", () => {
    const state = play(
      { type: "start", at: 0 },
      { type: "spawn", round: round("a", "x"), at: 0 },
    );

    assert.equal(
      nextVisibleAt({
        ...wordbiesReducer(state, { type: "clock", at: WALK * 0.9 }),
        sent: 5,
      }),
      WALK,
    );
  });

  it("is a Wordbie's next hint letter, from half its walk", () => {
    const sent = {
      ...play(
        { type: "start", at: 0 },
        { type: "spawn", round: round("a", "abcd"), at: 0 },
      ),
      sent: 5,
    };
    // 4 letters show 3 at even steps over the second half of its walk.
    const step = WALK / 2 / 3;

    assert.equal(nextVisibleAt(sent), WALK / 2);
    assert.equal(
      nextVisibleAt(wordbiesReducer(sent, { type: "clock", at: WALK / 2 })),
      WALK / 2 + step,
    );
    assert.equal(
      nextVisibleAt(wordbiesReducer(sent, { type: "clock", at: WALK * 0.9 })),
      WALK,
    );
  });

  it("is a Wordbie getting close to Stik, once its hints are all shown", () => {
    const sent = {
      ...play(
        { type: "start", at: 0 },
        { type: "spawn", round: round("a", "ab"), at: 0 },
      ),
      sent: 5,
    };
    const closeFrom = WALK * WORDBIES.dangerFrom;

    assert.equal(
      nextVisibleAt(wordbiesReducer(sent, { type: "clock", at: WALK / 2 })),
      closeFrom,
    );
    assert.equal(
      nextVisibleAt(wordbiesReducer(sent, { type: "clock", at: closeFrom })),
      WALK,
    );
  });

  it("is a Wordbie with a one-letter answer getting close to Stik", () => {
    const state = play(
      { type: "start", at: 0 },
      { type: "spawn", round: round("a", "x"), at: 0 },
    );

    assert.equal(
      nextVisibleAt({ ...state, sent: 5 }),
      WALK * WORDBIES.dangerFrom,
    );
  });

  it("is the WAVE band ending", () => {
    const state = { ...play({ type: "start", at: 0 }), sent: 5 };

    assert.equal(nextVisibleAt({ ...state, bandUntil: 1_800 }), 1_800);
  });

  it("is a wrong answer's stun ending, then the combo's", () => {
    const state = {
      ...play({ type: "start", at: 0 }, { type: "clock", at: 1_000 }),
      sent: 5,
    };

    assert.equal(
      nextVisibleAt({ ...state, stunUntil: 1_500, comboUntil: 3_000 }),
      1_500,
    );
    assert.equal(nextVisibleAt({ ...state, comboUntil: 3_000 }), 3_000);
  });

  it("is a knockout's frames ending", () => {
    const state = play(
      { type: "start", at: 0 },
      { type: "spawn", round: round("a", "x"), at: 0 },
      { type: "answer", hit: 1, given: "x", at: 1_000 },
    );

    assert.equal(
      nextVisibleAt({ ...state, sent: 5, comboUntil: 0 }),
      1_000 + WORDBIES.knockoutMs,
    );
  });

  it("is a miss tag going", () => {
    const state = play(
      { type: "start", at: 0 },
      { type: "spawn", round: round("a", "x"), at: 0 },
      { type: "clock", at: WALK },
    );

    assert.equal(
      nextVisibleAt({ ...state, sent: 5 }),
      WALK + WORDBIES.missTagMs,
    );
  });

  it("has nothing due while the run is paused", () => {
    const state = play(
      { type: "start", at: 0 },
      { type: "spawn", round: round("a"), at: 0 },
      { type: "pause", at: 500 },
    );

    assert.equal(nextVisibleAt(state), Infinity);
  });

  it("has nothing due when nothing will change", () => {
    const state = { ...play({ type: "start", at: 0 }), sent: 5 };

    assert.equal(nextVisibleAt(state), Infinity);
  });
});
