/**
 * Unit tests for resolving a round: hearts, score, combo and comebacks.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { type DuelState, initialDuel } from "./duel.ts";
import { resolveRound } from "./resolveRound.ts";
import type { Round } from "./types.ts";

const lang = { lang: "xx", dir: "ltr" as const };

const round: Round = {
  itemId: "item",
  promptId: "word",
  tier: 2,
  promptKind: "gap",
  prompt: { ...lang, text: "a ___ c" },
  gap: { before: "a ", after: " c" },
  accepted: ["b"],
  reveal: { ...lang, text: "b" },
  answerLang: { code: "xx", dir: "ltr", name: "Test", script: "latin" },
  options: ["b", "d"],
};

function playing(extra: Partial<DuelState> = {}): DuelState {
  return {
    ...initialDuel(round, { minigame: "word-strike" }),
    phase: "playing",
    startedAt: 100,
    roundShownAt: 400,
    ...extra,
  };
}

describe("resolveRound", () => {
  it("ignores a pick when no round is playing", () => {
    const idle = initialDuel(round, { minigame: "word-strike" });

    assert.equal(
      resolveRound(idle, { loser: "rival", reason: "correct", at: 1 }),
      idle,
    );
  });

  it("scores a right answer by tier and combo, and logs the round", () => {
    const after = resolveRound(playing({ combo: 2 }), {
      loser: "rival",
      reason: "correct",
      given: "b",
      at: 1000,
    });

    assert.equal(after.phase, "resolving");
    assert.equal(after.combo, 3);
    assert.equal(after.score, 60);
    assert.equal(after.outcome?.points, 60);
    assert.equal(after.hearts.rival, playing().hearts.rival - 1);
    assert.deepEqual(after.rounds.at(-1), {
      round,
      reason: "correct",
      given: "b",
      answerMs: 600,
      atMs: 900,
      stage: 1,
    });
  });

  it("breaks your heart and the combo on a miss", () => {
    const after = resolveRound(playing({ combo: 4, fxKey: 7 }), {
      loser: "you",
      reason: "timeout",
      at: 1000,
    });

    assert.equal(after.combo, 0);
    assert.equal(after.score, 0);
    assert.equal(after.hearts.you, playing().hearts.you - 1);
    assert.equal(after.hurtKey, 8);
    assert.equal(after.rounds.at(-1)?.answerMs, null);
  });

  it("counts one comeback per last-missed item", () => {
    const after = resolveRound(playing({ lastMissed: ["item", "other"] }), {
      loser: "rival",
      reason: "correct",
      at: 1000,
    });

    assert.equal(after.outcome?.comeback, true);
    assert.deepEqual(after.lastMissed, ["other"]);
  });

  it("ends the duel on your last heart, beating the best, which stays until it is saved", () => {
    const after = resolveRound(
      playing({ hearts: { you: 1, rival: 3 }, score: 30, best: 20 }),
      { loser: "you", reason: "wrong", given: "d", at: 1000 },
    );

    assert.equal(after.outcome?.gameOver, true);
    assert.equal(after.beatsBest, true);
    assert.equal(after.newBest, false);
    assert.equal(after.best, 20);
  });
});

describe("resolveRound in a daily challenge", () => {
  /** A daily of 10 items, played through `misses` misses in a row. */
  function missedInARow(misses: number): DuelState {
    let state = playing({ dailyTotal: 10 });

    for (let i = 0; i < misses; i++) {
      state = resolveRound(
        { ...state, phase: "playing" },
        { loser: "you", reason: "timeout", at: 1000 + i },
      );
    }

    return state;
  }

  it("keeps going after more misses than a duel has hearts", () => {
    const after = missedInARow(4);

    assert.equal(after.outcome?.gameOver, false);
    assert.equal(after.rounds.length, 4);
    assert.equal(after.hearts.you, playing().hearts.you);
  });

  it("still breaks the miss's heart for its band and flash", () => {
    assert.equal(missedInARow(1).hurtKey, 1);
  });

  it("ends on the 10th item, whatever was missed", () => {
    const ninth = missedInARow(9);

    assert.equal(ninth.outcome?.gameOver, false);
    assert.equal(missedInARow(10).outcome?.gameOver, true);
  });
});

describe("resolveRound in a story game", () => {
  /** A story game of 4 YOU lines, played with these outcomes in order. */
  function played(...right: boolean[]): DuelState {
    let state = playing({ storyLines: 4, best: 0 });

    for (const [i, r] of right.entries()) {
      state = resolveRound(
        { ...state, phase: "playing" },
        r
          ? { loser: "rival", reason: "correct", given: "b", at: 1000 + i }
          : { loser: "you", reason: "wrong", given: "d", at: 1000 + i },
      );
    }

    return state;
  }

  it("breaks a heart of yours on a miss", () => {
    assert.equal(played(false).hearts.you, playing().hearts.you - 1);
  });

  it("ends after its last YOU line, with a heart left", () => {
    assert.equal(played(true, false, true).outcome?.gameOver, false);
    assert.equal(played(true, false, true, false).outcome?.gameOver, true);
  });

  it("ends out of hearts before its last line", () => {
    const lost = played(false, false, false);

    assert.equal(lost.outcome?.gameOver, true);
    assert.equal(lost.hearts.you, 0);
  });

  it("keeps no best score", () => {
    const over = played(true, true, true, true);

    assert.equal(over.beatsBest, false);
    assert.equal(over.best, 0);
  });
});
