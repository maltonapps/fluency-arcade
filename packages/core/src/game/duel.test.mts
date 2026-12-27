/**
 * Unit tests for the duel reducer: chosen pairs, boards and spoken rounds (ADR 0002).
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  afterRounds,
  duelReducer,
  type DuelState,
  initialDuel,
  padScore,
  reviewAsked,
  scoredPoints,
} from "./duel.ts";
import type { Round } from "./types.ts";

const lang = { lang: "xx", dir: "ltr" as const };

/** A gap round with no answers, the prompt standing in for the reveal. */
const dealt: Round = {
  itemId: "item",
  promptId: "gap",
  tier: 1,
  promptKind: "gap",
  prompt: { ...lang, text: "a ___ c" },
  gap: { before: "a ", after: " c" },
  accepted: [],
  reveal: { ...lang, text: "a ___ c" },
  answerLang: { code: "xx", dir: "ltr", name: "Test", script: "latin" },
  options: ["b", "d", "e"],
};
const decided: Round = {
  ...dealt,
  accepted: ["b"],
  reveal: { ...lang, text: "b" },
};

describe("resolve in solo with a chosen pair (Matching pairs)", () => {
  const soloPlaying = (): DuelState => {
    const countdown = duelReducer(
      {
        ...initialDuel(dealt, { minigame: "gap-guard" }),
        lastMissed: ["other"],
      },
      { type: "countdown" },
    );

    return duelReducer(countdown, { type: "start", round: dealt, at: 0 });
  };
  const chosen: Round = { ...dealt, itemId: "other", tier: 3 };

  it("scores and logs the pair the player chose, not the board's lead pair", () => {
    const after = duelReducer(soloPlaying(), {
      type: "resolve",
      loser: "rival",
      reason: "correct",
      round: chosen,
      at: 1,
    });

    assert.equal(after.outcome?.points, 10 * 3);
    assert.equal(after.rounds.at(-1)?.round.itemId, "other");
  });

  it("counts a comeback for the chosen item", () => {
    const after = duelReducer(soloPlaying(), {
      type: "resolve",
      loser: "rival",
      reason: "correct",
      round: chosen,
      at: 1,
    });

    assert.equal(after.outcome?.comeback, true);
    assert.deepEqual(after.lastMissed, []);
  });
});

describe("a Matching pairs board is one stage", () => {
  const pair = (itemId: string) => ({
    itemId,
    tier: 1,
    word: { ...lang, text: itemId },
    meaning: { ...lang, text: itemId },
  });
  const board = (locked: string[]) => ({
    id: "1",
    pairs: [pair("a"), pair("b"), pair("c")],
    tiles: [],
    locked,
  });
  const playingOn = (locked: string[]): DuelState => {
    const round: Round = { ...dealt, itemId: "c", board: board(locked) };
    const countdown = duelReducer(
      initialDuel(round, { minigame: "gap-guard" }),
      { type: "countdown" },
    );

    return duelReducer(countdown, { type: "start", round, at: 0 });
  };

  it("clears when the last pair locks in, whatever the rival's hearts", () => {
    const last = duelReducer(playingOn(["a", "b"]), {
      type: "resolve",
      loser: "rival",
      reason: "correct",
      at: 1,
    });

    assert.equal(last.outcome?.stageCleared, true);
    assert.equal(
      duelReducer(last, { type: "next", round: dealt, at: 2 }).stage,
      2,
    );
  });

  it("does not clear on an earlier pair, even the third right one", () => {
    const state = { ...playingOn(["a"]), hearts: { you: 3, rival: 1 } };
    const after = duelReducer(state, {
      type: "resolve",
      loser: "rival",
      reason: "correct",
      at: 1,
    });

    assert.equal(after.outcome?.stageCleared, false);
  });

  it("a fuse that runs out breaks a heart and does not clear", () => {
    const after = duelReducer(playingOn(["a"]), {
      type: "resolve",
      loser: "you",
      reason: "timeout",
      at: 1,
    });

    assert.equal(after.hearts.you, 2);
    assert.equal(after.outcome?.stageCleared, false);
  });
});

describe("a spoken round's fuse", () => {
  const spoken: Round = { ...decided, spoken: true };

  function startWith(round: Round): DuelState {
    const countdown = duelReducer(
      initialDuel(round, { minigame: "gap-guard" }),
      { type: "countdown" },
    );

    return duelReducer(countdown, { type: "start", round, at: 0 });
  }

  it("waits until the word has been spoken once", () => {
    const state = startWith(spoken);

    assert.equal(state.promptSpoken, false);
    assert.equal(duelReducer(state, { type: "spoken" }).promptSpoken, true);
  });

  it("burns from the start on every other round", () => {
    assert.equal(startWith(decided).promptSpoken, true);
  });

  it("waits again on the next spoken round", () => {
    const resolved = duelReducer(
      duelReducer(startWith(spoken), { type: "spoken" }),
      { type: "resolve", loser: "rival", reason: "correct", at: 1 },
    );
    const next = duelReducer(resolved, { type: "next", round: spoken, at: 2 });

    assert.equal(next.promptSpoken, false);
  });

  it("ignores a late report once the round is over", () => {
    const resolved = duelReducer(startWith(spoken), {
      type: "resolve",
      loser: "you",
      reason: "wrong",
      at: 1,
    });

    assert.equal(duelReducer(resolved, { type: "spoken" }), resolved);
  });
});

describe("castSeed, the seed a game's scene deals its cast from", () => {
  const ready = () => initialDuel(dealt, { minigame: "numbers" });
  const countdown = (state: DuelState) =>
    duelReducer(state, { type: "countdown" });
  const start = (state: DuelState, at: number) =>
    duelReducer(state, { type: "start", round: dealt, at });

  it("is the same on the ready screen, the countdown and the duel it starts", () => {
    const idle = ready();
    const playing = start(countdown(idle), 5000);

    assert.equal(countdown(idle).castSeed, idle.castSeed);
    assert.equal(playing.castSeed, idle.castSeed);
  });

  it("changes for the next duel, from the countdown on", () => {
    const first = start(countdown(ready()), 5000);
    const over: DuelState = { ...first, phase: "gameOver" };
    const again = countdown(over);

    assert.notEqual(again.castSeed, first.castSeed);
    assert.equal(start(again, 9000).castSeed, again.castSeed);
  });
});

describe("padScore", () => {
  it("shows a score as four digits, as the HUD and best plates do", () => {
    assert.equal(padScore(0), "0000");
    assert.equal(padScore(42), "0042");
    assert.equal(padScore(12_345), "12345");
  });
});

describe("a round with its own fuse (a built sentence on EASY)", () => {
  const sentence: Round = {
    ...decided,
    spoken: true,
    fuse: { of: "sentences-build", difficulty: "easy" },
  };
  const started = () =>
    duelReducer(
      duelReducer(initialDuel(decided, { minigame: "listening" }), {
        type: "countdown",
      }),
      { type: "start", round: sentence, at: 0 },
    );

  it("shows the sample's own fuse on the ready screen", () => {
    assert.equal(
      initialDuel(sentence, { minigame: "listening" }).fuseMs,
      21_600,
    );
  });

  it("starts at its answer's fuse at its difficulty, not the duel's", () => {
    assert.equal(started().fuseMs, 21_600);
  });

  it("shortens it a step on the next stage", () => {
    const cleared = {
      ...started(),
      phase: "resolving" as const,
      outcome: {
        loser: "rival" as const,
        reason: "correct" as const,
        points: 0,
        stageCleared: true,
        comeback: false,
        gameOver: false,
      },
    };
    const next = duelReducer(cleared, { type: "next", round: sentence, at: 1 });

    assert.equal(next.fuseMs, 20_250);
  });
});

describe("scoredPoints", () => {
  it("is an outcome's points, and the stage bonus when it clears a stage", () => {
    assert.equal(scoredPoints({ points: 20, stageCleared: false }), 20);
    assert.equal(scoredPoints({ points: 20, stageCleared: true }), 70);
  });
});

describe("a daily challenge", () => {
  it("has no stages: five right in a row keep stage 1 and its starting fuse", () => {
    const kind = { dailyTotal: 5, minigame: "multiple-choice" } as const;
    let state = duelReducer(
      duelReducer(initialDuel(dealt, kind), { type: "countdown" }),
      { type: "start", round: dealt, at: 0 },
    );
    const startFuse = state.fuseMs;

    for (let at = 1; at <= 5; at++) {
      state = duelReducer(state, {
        type: "resolve",
        loser: "rival",
        reason: "correct",
        at,
      });

      assert.equal(state.outcome?.stageCleared, false);

      state = duelReducer(state, { type: "next", round: dealt, at });
    }

    assert.equal(state.stage, 1);
    assert.equal(state.fuseMs, startFuse);
  });
});

describe("ready, BACK from a duel to its ready screen (#1175)", () => {
  const playing = () =>
    duelReducer(
      duelReducer(initialDuel(dealt, { minigame: "numbers" }), {
        type: "countdown",
      }),
      { type: "start", round: decided, at: 5000 },
    );

  it("takes a live round back to a fresh ready screen", () => {
    const missed = duelReducer(playing(), {
      type: "resolve",
      loser: "you",
      reason: "wrong",
      given: "d",
      at: 6000,
    });

    assert.equal(missed.hearts.you, 2);
    const ready = duelReducer(missed, { type: "ready" });

    assert.equal(ready.phase, "idle");
    assert.equal(ready.hearts.you, 3);
    assert.deepEqual(ready.rounds, []);
    assert.equal(ready.score, 0);
  });

  it("takes game over back to the ready screen, keeping the best", () => {
    const over: DuelState = { ...playing(), phase: "gameOver", best: 40 };
    const ready = duelReducer(over, { type: "ready" });

    assert.equal(ready.phase, "idle");
    assert.equal(ready.best, 40);
  });

  it("tells a new best once it is saved, and starts the next duel with nothing told", () => {
    const over: DuelState = {
      ...playing(),
      phase: "gameOver",
      startedAt: 5000,
      best: 40,
      beatsBest: true,
    };
    const saved = duelReducer(over, {
      type: "save",
      step: "done",
      game: 5000,
      best: 50,
    });

    assert.deepEqual([saved.newBest, saved.best], [true, 50]);
    const next = duelReducer(saved, { type: "countdown" });

    assert.deepEqual(
      [next.beatsBest, next.newBest, next.save, next.best],
      [false, false, null, 50],
    );
  });

  it("deals the next duel's cast on the ready screen", () => {
    const over: DuelState = { ...playing(), phase: "gameOver" };

    assert.equal(duelReducer(over, { type: "ready" }).castSeed, 5000);
  });

  it("does nothing on the ready screen", () => {
    const idle = initialDuel(dealt, { minigame: "numbers" });

    assert.equal(duelReducer(idle, { type: "ready" }), idle);
  });
});

describe("reviewAsked", () => {
  const lang = (text: string, code: string) => ({
    text,
    lang: code,
    dir: "ltr" as const,
  });

  it("is the word heard when its meaning was picked, so the row isn't the meaning twice (#1251)", () => {
    const round = {
      spoken: true,
      prompt: lang("perro", "es"),
      translation: lang("dog", "en"),
      reveal: lang("dog", "en"),
    };

    assert.equal(reviewAsked(round)?.text, "perro");
  });

  it("is the meaning of a sentence heard and built, whose answer is the sentence", () => {
    const round = {
      spoken: true,
      prompt: lang("El perro come.", "es"),
      translation: lang("The dog eats.", "en"),
      reveal: lang("El perro come.", "es"),
    };

    assert.equal(reviewAsked(round)?.text, "The dog eats.");
  });

  it("is a gap sentence's translation, and any other round's prompt", () => {
    const shown = { prompt: lang("dog", "en"), reveal: lang("perro", "es") };
    const gap = {
      ...shown,
      gap: { before: "El ", after: " come." },
      translation: lang("The dog eats.", "en"),
    };

    assert.equal(reviewAsked(gap)?.text, "The dog eats.");
    assert.equal(reviewAsked(shown)?.text, "dog");
  });
});

describe("afterRounds, a practice duel's items still to be answered right", () => {
  const round = (itemId: string, reason: "correct" | "wrong") => ({
    round: { ...dealt, itemId },
    reason,
    answerMs: 1,
    atMs: 1,
    stage: 1,
  });

  it("leaves out an item answered right, and keeps those missed or not asked yet", () => {
    assert.deepEqual(
      afterRounds(
        ["a", "b", "c"],
        [round("a", "correct"), round("b", "wrong")],
      ),
      ["b", "c"],
    );
  });

  it("brings back an item missed after it was answered right", () => {
    assert.deepEqual(afterRounds(["c"], [round("a", "wrong")]), ["c", "a"]);
  });
});
