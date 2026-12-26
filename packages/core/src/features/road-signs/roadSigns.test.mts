/**
 * Unit tests for a Road signs run's reducer (#1318).
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type { Difficulty, Round } from "../../game/types.ts";
import { askableWords, loadPack } from "../../packs/index.ts";
import {
  initialRoadSigns,
  moreToAnswer,
  type RoadSignsAction,
  roadSignsReducer,
  type RoadSignsState,
} from "./roadSigns.ts";
import { signRound } from "./signRounds.ts";

const ko = await loadPack("ko-en");
const words = askableWords(ko).filter((w) => w.tier === 1);
const signs = words.slice(0, 40).map((w) => signRound(ko, w, null));
const right = (round: Round) => round.reveal.text;
const wrong = (round: Round) => {
  const option = round.options?.find((o) => o !== round.reveal.text);

  assert.ok(option);

  return option;
};
const play = (state: RoadSignsState, actions: RoadSignsAction[]) =>
  actions.reduce(roadSignsReducer, state);

/** A run at GO with its first round's signs dealt at 1000 ms. */
const started = (
  difficulty: Difficulty,
  first: Round[],
  best: number | null = null,
) =>
  play(initialRoadSigns(signs[0], best), [
    { type: "countdown" },
    { type: "tick" },
    { type: "tick" },
    { type: "tick" },
    { type: "go", signs: first, difficulty, at: 1000 },
  ]);

/** A NORMAL run with its first sign gone and its answers showing at 3000 ms. */
const answering = (best: number | null = null) =>
  roadSignsReducer(started("normal", [signs[0]], best), {
    type: "passed",
    at: 3000,
  });

/** Reads `n` more signs right on NORMAL, each dealt, passed and picked 1 s apart, from an outcome or an open answer. */
function readRight(from: RoadSignsState, n: number, firstSign: number) {
  let state = from;
  let at = 10_000 * firstSign;

  for (let i = 0; i < n; i += 1) {
    const round = signs[firstSign + i];

    if (state.phase === "resolving") {
      state = play(state, [
        { type: "deal", signs: [round], at },
        { type: "passed", at: at + 2000 },
      ]);
    }

    state = roadSignsReducer(state, {
      type: "pick",
      option: right(state.round),
      at: at + 3000,
    });
    at += 10_000;
  }

  return state;
}

describe("a Road signs run", () => {
  it("waits on its ready screen with three hearts and no fastest sign", () => {
    const state = initialRoadSigns(signs[0], 120);

    assert.equal(state.phase, "idle");
    assert.equal(state.hearts.you, 3);
    assert.equal(state.best, 120);
    assert.equal(state.fastestMs, null);
    assert.equal(state.minigame, "word-strike");
  });

  it("starts at GO with the sign up, at the difficulty's stage 1 sign time and answer time", () => {
    for (const [difficulty, signMs, fuseMs] of [
      ["easy", 2200, 8000],
      ["normal", 1600, 6000],
      ["hard", 1600, 6000],
    ] as const) {
      const state = started(difficulty, [signs[0], signs[1]]);

      assert.equal(state.phase, "playing");
      assert.equal(state.step, "sign");
      assert.equal(state.turn, 0);
      assert.equal(state.signMs, signMs);
      assert.equal(state.fuseMs, fuseMs);
      // The answer's fuse waits while the sign is up.
      assert.equal(state.promptSpoken, false);
    }
  });

  it("ignores GO outside the countdown, and with no signs", () => {
    const idle = initialRoadSigns(signs[0], null);

    assert.equal(
      roadSignsReducer(idle, {
        type: "go",
        signs: [signs[1]],
        difficulty: "normal",
        at: 5,
      }),
      idle,
    );

    const counting = roadSignsReducer(idle, { type: "countdown" });

    assert.equal(
      roadSignsReducer(counting, {
        type: "go",
        signs: [],
        difficulty: "normal",
        at: 5,
      }),
      counting,
    );
  });

  it("takes no answer while the sign is up: a pick or a timeout changes nothing", () => {
    const up = started("normal", [signs[0]]);

    assert.equal(
      roadSignsReducer(up, { type: "pick", option: right(signs[0]), at: 1500 }),
      up,
    );
    assert.equal(
      roadSignsReducer(up, { type: "pick", option: wrong(signs[0]), at: 1500 }),
      up,
    );
    assert.equal(
      roadSignsReducer(up, {
        type: "resolve",
        loser: "you",
        reason: "timeout",
        at: 1500,
      }),
      up,
    );
  });

  it("opens the answers when the sign has gone, the answer time counted from then", () => {
    const state = answering();

    assert.equal(state.step, "answer");
    assert.equal(state.round, signs[0]);
    assert.equal(state.roundShownAt, 3000);
    assert.equal(state.promptSpoken, true);
  });

  it("ignores a sign passing when none is up", () => {
    const state = answering();

    assert.equal(roadSignsReducer(state, { type: "passed", at: 3500 }), state);
  });

  it("scores a right pick as a solo duel does and keeps the time taken", () => {
    const state = roadSignsReducer(answering(), {
      type: "pick",
      option: right(signs[0]),
      at: 4200,
    });

    assert.equal(state.phase, "resolving");
    assert.equal(state.outcome?.loser, "rival");
    assert.equal(state.score, 10);
    assert.equal(state.combo, 1);
    assert.equal(state.hearts.you, 3);
    assert.deepEqual(
      state.rounds.map((r) => [r.round.itemId, r.reason, r.given, r.answerMs]),
      [[signs[0].itemId, "correct", right(signs[0]), 1200]],
    );
  });

  it("breaks a heart and the combo on a wrong pick, and keeps what was picked", () => {
    const state = roadSignsReducer(answering(), {
      type: "pick",
      option: wrong(signs[0]),
      at: 4000,
    });

    assert.equal(state.outcome?.loser, "you");
    assert.equal(state.outcome.reason, "wrong");
    assert.equal(state.hearts.you, 2);
    assert.equal(state.score, 0);
    assert.equal(state.rounds[0].given, wrong(signs[0]));
    assert.equal(state.rounds[0].answerMs, 1000);
  });

  it("ignores a pick that is none of the round's four answers", () => {
    const state = answering();

    assert.equal(
      roadSignsReducer(state, { type: "pick", option: "", at: 4000 }),
      state,
    );
  });

  it("breaks a heart when the answer time runs out, with no time taken", () => {
    const state = roadSignsReducer(answering(), {
      type: "resolve",
      loser: "you",
      reason: "timeout",
      at: 9000,
    });

    assert.equal(state.outcome?.reason, "timeout");
    assert.equal(state.hearts.you, 2);
    assert.equal(state.rounds[0].answerMs, null);
  });

  it("takes only a timeout from the clock, never another outcome", () => {
    const state = answering();

    assert.equal(
      roadSignsReducer(state, {
        type: "resolve",
        loser: "rival",
        reason: "correct",
        at: 4000,
      }),
      state,
    );
  });

  it("multiplies points by the combo, up to five, and by the word's tier", () => {
    const tier2 = signRound(
      ko,
      askableWords(ko).filter((w) => w.tier === 2)[0],
      null,
    );
    let state = readRight(answering(), 4, 0);

    // 10 + 20 + 30 + 40.
    assert.equal(state.score, 100);
    state = play(state, [
      { type: "deal", signs: [tier2], at: 90_000 },
      { type: "passed", at: 92_000 },
      { type: "pick", option: right(tier2), at: 93_000 },
    ]);
    // The fifth: 10 × tier 2 × 5, and the stage's 50.
    assert.equal(state.outcome?.points, 100);
    assert.equal(state.score, 250);
  });

  it("clears a stage on every fifth sign read right, and the next signs stand for less time", () => {
    let state = readRight(answering(), 4, 0);

    assert.equal(state.outcome?.stageCleared, false);
    state = readRight(state, 1, 4);
    assert.equal(state.outcome?.stageCleared, true);
    assert.equal(state.stage, 1);

    state = roadSignsReducer(state, {
      type: "deal",
      signs: [signs[5]],
      at: 60_000,
    });
    assert.equal(state.stage, 2);
    assert.equal(state.signMs, 1360);
    assert.equal(state.fuseMs, 6000);
    assert.equal(state.step, "sign");

    // A miss in between doesn't reset the count: five more right, however they come.
    state = play(state, [
      { type: "passed", at: 62_000 },
      { type: "pick", option: wrong(signs[5]), at: 63_000 },
    ]);
    state = readRight(state, 4, 6);
    assert.equal(state.outcome?.stageCleared, false);
    state = readRight(state, 1, 10);
    assert.equal(state.outcome?.stageCleared, true);
  });

  it("deals the next round only after an outcome, and never after the last heart", () => {
    const open = answering();

    assert.equal(
      roadSignsReducer(open, { type: "deal", signs: [signs[1]], at: 4000 }),
      open,
    );

    let state = open;

    for (const i of [0, 1, 2]) {
      state = play(state, [
        { type: "pick", option: wrong(signs[i]), at: 5000 },
        { type: "deal", signs: [signs[i + 1]], at: 6000 },
        { type: "passed", at: 7000 },
      ]);
    }

    assert.equal(state.hearts.you, 0);
    assert.equal(state.outcome?.gameOver, true);
    assert.equal(state.phase, "resolving");
    assert.equal(
      roadSignsReducer(state, { type: "gameOver" }).phase,
      "gameOver",
    );
  });

  it("keeps the shortest sign time of a sign read right as the fastest sign", () => {
    let state = readRight(answering(), 5, 0);

    assert.equal(state.fastestMs, 1600);
    // Stage 2's sign, missed: not the fastest.
    state = play(state, [
      { type: "deal", signs: [signs[5]], at: 60_000 },
      { type: "passed", at: 62_000 },
      { type: "pick", option: wrong(signs[5]), at: 63_000 },
    ]);
    assert.equal(state.fastestMs, 1600);
    state = readRight(state, 1, 6);
    assert.equal(state.fastestMs, 1360);
  });

  it("has no fastest sign in a run with no right answer, and keeps it at game over", () => {
    let state = answering();

    for (const i of [0, 1, 2]) {
      state = play(state, [
        { type: "resolve", loser: "you", reason: "timeout", at: 9000 },
        { type: "deal", signs: [signs[i + 1]], at: 10_000 },
        { type: "passed", at: 11_000 },
      ]);
    }

    state = roadSignsReducer(state, { type: "gameOver" });
    assert.equal(state.phase, "gameOver");
    assert.equal(state.fastestMs, null);

    const won = roadSignsReducer(
      play(readRight(answering(), 1, 0), [
        { type: "deal", signs: [signs[1]], at: 20_000 },
        { type: "passed", at: 21_000 },
      ]),
      { type: "pick", option: wrong(signs[1]), at: 22_000 },
    );

    assert.equal(won.fastestMs, 1600);
  });

  it("marks a new best for an account at game over, and none for a guest", () => {
    const over = (best: number | null) => {
      let state = readRight(answering(best), 1, 0);

      for (const i of [1, 2, 3]) {
        state = play(state, [
          { type: "deal", signs: [signs[i]], at: 20_000 },
          { type: "passed", at: 21_000 },
          { type: "pick", option: wrong(signs[i]), at: 22_000 },
        ]);
      }

      return roadSignsReducer(state, { type: "gameOver" });
    };

    const beaten = over(5);

    assert.deepEqual([beaten.beatsBest, beaten.newBest], [true, false]);
    const saved = roadSignsReducer(beaten, {
      type: "save",
      step: "done",
      game: beaten.startedAt,
      best: 10,
    });

    assert.deepEqual([saved.newBest, saved.best], [true, 10]);
    assert.equal(over(500).beatsBest, false);
    assert.equal(over(null).beatsBest, false);
  });

  it("starts the next run fresh from game over, and BACK returns to the ready screen", () => {
    let state = answering(0);

    for (const i of [0, 1, 2]) {
      state = play(state, [
        { type: "pick", option: wrong(signs[i]), at: 5000 },
        { type: "deal", signs: [signs[i + 1]], at: 6000 },
        { type: "passed", at: 7000 },
      ]);
    }

    const over = roadSignsReducer(state, { type: "gameOver" });
    const again = roadSignsReducer(over, { type: "countdown" });

    assert.equal(again.phase, "countdown");
    assert.equal(again.hearts.you, 3);
    assert.equal(again.rounds.length, 0);
    assert.equal(again.fastestMs, null);
    assert.equal(again.step, "sign");

    const ready = roadSignsReducer(readRight(answering(), 1, 0), {
      type: "ready",
    });

    assert.equal(ready.phase, "idle");
    assert.equal(ready.fastestMs, null);
  });

  it("ignores a duel's own start and next: its rounds are dealt as signs", () => {
    const counting = roadSignsReducer(initialRoadSigns(signs[0], null), {
      type: "countdown",
    });

    assert.equal(
      roadSignsReducer(counting, { type: "start", round: signs[1], at: 5 }),
      counting,
    );

    const outcome = readRight(answering(), 1, 0);

    assert.equal(
      roadSignsReducer(outcome, { type: "next", round: signs[1], at: 5 }),
      outcome,
    );
  });
});

describe("HARD's two signs", () => {
  const pair = [signs[0], signs[1]];
  /** Both signs gone, the first sign's answers showing at 5000 ms. */
  const first = () =>
    play(started("hard", pair), [
      { type: "passed", at: 3000 },
      { type: "passed", at: 5000 },
    ]);

  it("pass one after the other before any answer shows", () => {
    const one = roadSignsReducer(started("hard", pair), {
      type: "passed",
      at: 3000,
    });

    assert.equal(one.step, "sign");
    assert.equal(one.turn, 1);
    assert.equal(one.promptSpoken, false);
    assert.equal(
      roadSignsReducer(one, { type: "pick", option: right(pair[0]), at: 3500 }),
      one,
    );

    const state = first();

    assert.equal(state.step, "answer");
    assert.equal(state.turn, 0);
    assert.equal(state.round, pair[0]);
    assert.equal(state.roundShownAt, 5000);
  });

  it("are answered in order, both scoring and counting toward the stage", () => {
    let state = roadSignsReducer(first(), {
      type: "pick",
      option: right(pair[0]),
      at: 6000,
    });

    assert.equal(moreToAnswer(state), true);
    // The next round isn't dealt while the second sign waits for its answer.
    assert.equal(
      roadSignsReducer(state, { type: "deal", signs: pair, at: 7000 }),
      state,
    );

    state = roadSignsReducer(state, { type: "answerNext", at: 7000 });
    assert.equal(state.phase, "playing");
    assert.equal(state.step, "answer");
    assert.equal(state.turn, 1);
    assert.equal(state.round, pair[1]);
    assert.equal(state.roundShownAt, 7000);

    state = roadSignsReducer(state, {
      type: "pick",
      option: right(pair[1]),
      at: 7800,
    });
    assert.equal(moreToAnswer(state), false);
    assert.equal(state.score, 30);
    assert.equal(state.hearts.rival, 3);
    assert.deepEqual(
      state.rounds.map((r) => [r.round.itemId, r.reason, r.answerMs]),
      [
        [pair[0].itemId, "correct", 1000],
        [pair[1].itemId, "correct", 800],
      ],
    );
    assert.equal(
      roadSignsReducer(state, { type: "answerNext", at: 9000 }),
      state,
    );
  });

  it("break one heart for a round with one miss", () => {
    const state = play(first(), [
      { type: "pick", option: right(pair[0]), at: 6000 },
      { type: "answerNext", at: 7000 },
      { type: "pick", option: wrong(pair[1]), at: 8000 },
    ]);

    assert.equal(state.hearts.you, 2);
    assert.equal(state.outcome?.loser, "you");
  });

  it("break one heart, never two, for a round with two misses, the second by a pick or by time", () => {
    for (const second of [
      { type: "pick", option: wrong(pair[1]), at: 8000 },
      { type: "resolve", loser: "you", reason: "timeout", at: 13_000 },
    ] satisfies RoadSignsAction[]) {
      const state = play(first(), [
        { type: "pick", option: wrong(pair[0]), at: 6000 },
        { type: "answerNext", at: 7500 },
        second,
      ]);

      assert.equal(state.hearts.you, 2);
      assert.equal(state.outcome?.loser, "you");
      assert.equal(state.outcome.gameOver, false);
      // No heart breaks again in the HUD.
      assert.equal(state.hurtKey, 0);
      assert.equal(state.combo, 0);
      assert.equal(state.rounds.length, 2);
    }
  });

  it("don't end the run on a second miss when one heart was left after the first", () => {
    let state = first();

    // Two rounds, a heart each.
    for (let i = 0; i < 2; i += 1) {
      state = play(state, [
        { type: "pick", option: wrong(state.round), at: 6000 },
        { type: "answerNext", at: 7500 },
        { type: "pick", option: right(pair[1]), at: 8000 },
        { type: "deal", signs: pair, at: 9000 },
        { type: "passed", at: 10_000 },
        { type: "passed", at: 11_000 },
      ]);
    }

    assert.equal(state.hearts.you, 1);
    // The third round's first miss takes the last heart: the run ends there.
    state = roadSignsReducer(state, {
      type: "pick",
      option: wrong(pair[0]),
      at: 12_000,
    });
    assert.equal(state.hearts.you, 0);
    assert.equal(state.outcome?.gameOver, true);
    assert.equal(moreToAnswer(state), false);
    assert.equal(
      roadSignsReducer(state, { type: "answerNext", at: 13_000 }),
      state,
    );
  });

  it("break a heart again in the next round", () => {
    const state = play(first(), [
      { type: "pick", option: wrong(pair[0]), at: 6000 },
      { type: "answerNext", at: 7500 },
      { type: "pick", option: wrong(pair[1]), at: 8000 },
      { type: "deal", signs: [signs[2], signs[3]], at: 9000 },
      { type: "passed", at: 10_000 },
      { type: "passed", at: 11_000 },
      { type: "pick", option: wrong(signs[2]), at: 12_000 },
    ]);

    assert.equal(state.hearts.you, 1);
    assert.equal(state.hurtKey, state.fxKey);
  });

  it("keep the sign time they stood for when the first answer clears a stage", () => {
    let state = first();

    // Four right over two rounds, then the fifth as a round's first answer.
    for (let i = 0; i < 2; i += 1) {
      state = play(state, [
        { type: "pick", option: right(pair[0]), at: 6000 },
        { type: "answerNext", at: 7000 },
        { type: "pick", option: right(pair[1]), at: 8000 },
        { type: "deal", signs: pair, at: 9000 },
        { type: "passed", at: 10_000 },
        { type: "passed", at: 11_000 },
      ]);
    }

    state = roadSignsReducer(state, {
      type: "pick",
      option: right(pair[0]),
      at: 12_000,
    });
    assert.equal(state.outcome?.stageCleared, true);
    state = roadSignsReducer(state, { type: "answerNext", at: 14_000 });
    assert.equal(state.stage, 2);
    // The second sign stood for stage 1's time.
    assert.equal(state.signMs, 1600);
    state = roadSignsReducer(state, {
      type: "pick",
      option: right(pair[1]),
      at: 15_000,
    });
    assert.equal(state.fastestMs, 1600);
    // One right into stage 2.
    assert.equal(state.hearts.rival, 4);
    state = roadSignsReducer(state, { type: "deal", signs: pair, at: 16_000 });
    assert.equal(state.signMs, 1360);
  });
});
