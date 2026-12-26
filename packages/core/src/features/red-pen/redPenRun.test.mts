/**
 * Unit tests for a Red pen run's reducer (#1308): every outcome of a round,
 * HARD's fix step, and the duel's hearts, stages and score under it.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { fuseForStage, RULES } from "../../config/game.ts";
import type { Difficulty, Round } from "../../game/types.ts";
import { loadPack } from "../../packs/index.ts";
import { ALL_GOOD, buildPenRound, redPenGaps } from "./redPenRounds.ts";
import {
  initialRedPen,
  type RedPenAction,
  redPenReducer,
  type RedPenState,
} from "./redPenRun.ts";

const ko = await loadPack("ko-en");
const gap = redPenGaps(ko)[0];
const [wrongOption, thirdOption] = gap.options.filter((o) => o !== gap.answer);
const wrongRound = (mode: Difficulty): Round =>
  buildPenRound(ko, gap, { filling: wrongOption, mode });
const rightRound = (mode: Difficulty): Round =>
  buildPenRound(ko, gap, { filling: gap.answer, mode });

const run = (state: RedPenState, ...actions: RedPenAction[]): RedPenState =>
  actions.reduce(redPenReducer, state);

/** A run on its first round, shown at 1,000 ms. */
function playing(round: Round, best: number | null = null): RedPenState {
  return run(
    initialRedPen(round, best),
    { type: "countdown" },
    { type: "tick" },
    { type: "tick" },
    { type: "tick" },
    { type: "start", round, at: 1000 },
  );
}

const wrongIndex = (round: Round) => round.pen?.wrong?.index ?? -1;
const otherIndex = (round: Round) => (wrongIndex(round) === 0 ? 1 : 0);

describe("initialRedPen", () => {
  it("opens on the ready screen with a solo duel's hearts and the account's best", () => {
    const state = initialRedPen(wrongRound("normal"), 120);

    assert.equal(state.phase, "idle");
    assert.equal(state.hearts.you, RULES.startHearts);
    assert.equal(state.best, 120);
    assert.equal(state.step, "spot");
    assert.equal(state.tapped, null);
    assert.equal(initialRedPen(wrongRound("normal"), null).best, null);
  });
});

describe("the time for a round", () => {
  it("is 18 s at stage 1, a second less each stage, never under 10 s", () => {
    assert.equal(playing(wrongRound("normal")).fuseMs, 18_000);
    assert.equal(fuseForStage("red-pen", 2), 17_000);
    assert.equal(fuseForStage("red-pen", 9), 10_000);
    assert.equal(fuseForStage("red-pen", 30), 10_000);
  });

  it("is EASY's 24.3 s down to 13.5 s, and HARD's is NORMAL's", () => {
    assert.equal(playing(wrongRound("easy")).fuseMs, 24_300);
    assert.equal(fuseForStage("red-pen", 30, "easy"), 13_500);
    assert.equal(playing(wrongRound("hard")).fuseMs, 18_000);
  });
});

describe("a wrong sentence", () => {
  it("is right when the wrong tile is tapped", () => {
    const round = wrongRound("normal");
    const state = run(playing(round), {
      type: "tap",
      index: wrongIndex(round),
      at: 3000,
    });

    assert.equal(state.phase, "resolving");
    assert.deepEqual(
      [state.outcome?.loser, state.outcome?.reason],
      ["rival", "correct"],
    );
    assert.equal(state.tapped, wrongIndex(round));
    assert.equal(state.hearts.you, RULES.startHearts);
    assert.equal(state.score, RULES.pointsPerHit * round.tier);
    assert.equal(state.combo, 1);
    assert.equal(state.rounds[0].given, round.pen?.tiles[wrongIndex(round)]);
    assert.equal(state.rounds[0].answerMs, 2000);
  });

  it("is a miss when another tile is tapped", () => {
    const round = wrongRound("normal");
    const state = run(playing(round), {
      type: "tap",
      index: otherIndex(round),
      at: 3000,
    });

    assert.deepEqual(
      [state.outcome?.loser, state.outcome?.reason],
      ["you", "wrong"],
    );
    assert.equal(state.tapped, otherIndex(round));
    assert.equal(state.hearts.you, RULES.startHearts - 1);
    assert.equal(state.rounds[0].given, round.pen?.tiles[otherIndex(round)]);
  });

  it("is a miss when ALL GOOD is pressed", () => {
    const state = run(playing(wrongRound("normal")), {
      type: "allGood",
      at: 3000,
    });

    assert.deepEqual(
      [state.outcome?.loser, state.outcome?.reason],
      ["you", "wrong"],
    );
    assert.equal(state.tapped, "allGood");
    assert.equal(state.rounds[0].given, ALL_GOOD);
  });
});

describe("a right sentence", () => {
  it("is right when ALL GOOD is pressed", () => {
    const state = run(playing(rightRound("normal")), {
      type: "allGood",
      at: 3000,
    });

    assert.deepEqual(
      [state.outcome?.loser, state.outcome?.reason],
      ["rival", "correct"],
    );
    assert.equal(state.rounds[0].given, ALL_GOOD);
    assert.equal(state.combo, 1);
  });

  it("is a miss when a tile is tapped, on HARD too, with no fix step", () => {
    for (const mode of ["normal", "hard"] as const) {
      const state = run(playing(rightRound(mode)), {
        type: "tap",
        index: 0,
        at: 3000,
      });

      assert.equal(state.phase, "resolving");
      assert.equal(state.step, "spot");
      assert.deepEqual(
        [state.outcome?.loser, state.outcome?.reason],
        ["you", "wrong"],
      );
      assert.equal(state.tapped, 0);
    }
  });
});

describe("running out of time", () => {
  it("is a miss on either kind of sentence, with nothing given", () => {
    for (const round of [wrongRound("normal"), rightRound("normal")]) {
      const state = run(playing(round), {
        type: "resolve",
        loser: "you",
        reason: "timeout",
        at: 15_000,
      });

      assert.deepEqual(
        [state.outcome?.loser, state.outcome?.reason],
        ["you", "timeout"],
      );
      assert.equal(state.tapped, null);
      assert.equal(state.rounds[0].given, undefined);
      assert.equal(state.rounds[0].answerMs, null);
    }
  });
});

describe("EASY", () => {
  it("ignores ALL GOOD", () => {
    const before = playing(wrongRound("easy"));

    assert.equal(redPenReducer(before, { type: "allGood", at: 3000 }), before);
  });
});

describe("HARD's fix step", () => {
  const round = wrongRound("hard");
  const spotted = () =>
    run(playing(round), { type: "tap", index: wrongIndex(round), at: 3000 });

  it("follows a right spot, with the round still live on the same clock", () => {
    const state = spotted();

    assert.equal(state.phase, "playing");
    assert.equal(state.step, "fix");
    assert.equal(state.tapped, wrongIndex(round));
    assert.equal(state.outcome, null);
    assert.equal(state.rounds.length, 0);
    assert.equal(state.roundShownAt, 1000);
  });

  it("is right when the answer is picked, timed from when the sentence showed", () => {
    const state = run(spotted(), { type: "fix", option: gap.answer, at: 5000 });

    assert.deepEqual(
      [state.outcome?.loser, state.outcome?.reason],
      ["rival", "correct"],
    );
    assert.equal(state.rounds[0].given, round.pen?.tiles[wrongIndex(round)]);
    assert.equal(state.rounds[0].answerMs, 4000);
  });

  it("is a miss when the third option is picked, kept as what was given", () => {
    const state = run(spotted(), {
      type: "fix",
      option: thirdOption,
      at: 5000,
    });

    assert.deepEqual(
      [state.outcome?.loser, state.outcome?.reason],
      ["you", "wrong"],
    );
    assert.equal(state.rounds[0].given, thirdOption);
    assert.equal(state.hearts.you, RULES.startHearts - 1);
  });

  it("can't pick the option chalked on the board, already known to be wrong", () => {
    const state = spotted();

    assert.equal(round.pen?.wrong?.filling, wrongOption);
    assert.equal(
      redPenReducer(state, { type: "fix", option: wrongOption, at: 5000 }),
      state,
    );
  });

  it("is a miss when the time runs out in it", () => {
    const state = run(spotted(), {
      type: "resolve",
      loser: "you",
      reason: "timeout",
      at: 15_000,
    });

    assert.equal(state.outcome?.reason, "timeout");
    assert.equal(state.step, "fix");
  });

  it("takes no tile, no ALL GOOD and no option that isn't the round's", () => {
    const state = spotted();

    assert.equal(
      redPenReducer(state, { type: "tap", index: 0, at: 4000 }),
      state,
    );
    assert.equal(redPenReducer(state, { type: "allGood", at: 4000 }), state);
    assert.equal(
      redPenReducer(state, { type: "fix", option: "nope", at: 4000 }),
      state,
    );
  });

  it("isn't open before the spot, nor on NORMAL", () => {
    const hard = playing(round);
    const normal = run(playing(wrongRound("normal")), {
      type: "tap",
      index: wrongIndex(round),
      at: 3000,
    });

    assert.equal(
      redPenReducer(hard, { type: "fix", option: gap.answer, at: 2000 }),
      hard,
    );
    assert.equal(normal.phase, "resolving");
  });
});

describe("what the reducer ignores", () => {
  it("takes no tap outside a live round, nor a tile the sentence doesn't have", () => {
    const round = wrongRound("normal");
    const ready = initialRedPen(round, null);
    const live = playing(round);
    const done = run(live, { type: "tap", index: wrongIndex(round), at: 3000 });

    assert.equal(redPenReducer(ready, { type: "tap", index: 0, at: 1 }), ready);
    assert.equal(redPenReducer(ready, { type: "allGood", at: 1 }), ready);
    assert.equal(
      redPenReducer(done, { type: "tap", index: 0, at: 4000 }),
      done,
    );
    assert.equal(
      redPenReducer(live, { type: "tap", index: 99, at: 2000 }),
      live,
    );
    assert.equal(
      redPenReducer(live, { type: "tap", index: -1, at: 2000 }),
      live,
    );
  });
});

describe("the run", () => {
  const round = wrongRound("hard");
  const right = (state: RedPenState, at: number) =>
    run(
      state,
      { type: "tap", index: wrongIndex(round), at },
      { type: "fix", option: gap.answer, at: at + 10 },
    );
  const next = (state: RedPenState, at: number) =>
    run(state, { type: "next", round, at });

  it("starts each sentence on the spot step with nothing tapped", () => {
    const state = next(right(playing(round), 2000), 3000);

    assert.equal(state.phase, "playing");
    assert.equal(state.step, "spot");
    assert.equal(state.tapped, null);
    assert.equal(state.roundShownAt, 3000);
  });

  it("clears a stage every time the stage bar fills, the next one a second shorter", () => {
    let state = playing(round);

    for (let i = 0; i < RULES.startHearts; i++) {
      state = right(
        i === 0 ? state : next(state, 2000 + i * 100),
        2050 + i * 100,
      );
    }

    assert.equal(state.outcome?.stageCleared, true);
    state = next(state, 9000);
    assert.equal(state.stage, 2);
    assert.equal(state.fuseMs, 17_000);
  });

  it("is over when the last heart breaks, with a new best for an account that beat its own", () => {
    let state = right(playing(round, 5), 2000);

    for (let i = 0; i < RULES.startHearts; i++) {
      state = run(next(state, 3000 + i * 100), {
        type: "allGood",
        at: 3050 + i * 100,
      });
    }

    assert.equal(state.outcome?.gameOver, true);
    state = run(state, { type: "gameOver" });
    assert.equal(state.phase, "gameOver");
    assert.equal(state.beatsBest, true);
    assert.equal(
      run(state, {
        type: "save",
        step: "done",
        game: state.startedAt,
        best: state.score,
      }).newBest,
      true,
    );
    assert.equal(state.rounds.length, RULES.startHearts + 1);
  });

  it("goes back to the ready screen on BACK, and play again starts clean", () => {
    const left = run(right(playing(round), 2000), { type: "ready" });

    assert.equal(left.phase, "idle");
    assert.equal(left.step, "spot");
    assert.equal(left.tapped, null);
    assert.equal(left.rounds.length, 0);

    const again = run(left, { type: "countdown" });

    assert.equal(again.phase, "countdown");
    assert.equal(again.score, 0);
  });
});
