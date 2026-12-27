/**
 * Unit tests for the sounds a Wordbies run plays: the countdown, every
 * knockout (higher up a combo, duller at +0), the buzz on a wrong answer, the
 * groan as a Wordbie gets close, the heart break, the waves and the end.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { RULES, WORDBIES } from "../../config/game.ts";
import type { Round } from "../../game/types.ts";
import {
  initialWordbies,
  type WordbiesAction,
  wordbiesReducer,
  type WordbiesState,
} from "./wordbies.ts";
import { wordbiesMode } from "./wordbiesMode.ts";
import { WORDBIES_RUN_SOUNDS, wordbiesSounds } from "./wordbiesSounds.ts";

const round = (id: string): Round => ({
  itemId: id,
  promptId: id,
  promptKind: "toBase",
  tier: 1,
  prompt: { text: id, lang: "ko", dir: "ltr" },
  accepted: [`${id}!`],
  reveal: { text: `${id}!`, lang: "en", dir: "ltr" },
  answerLang: { code: "en", dir: "ltr", script: "latin", name: "English" },
});

/** Wave 1's walk and spawn gap on NORMAL with TYPE. */
const { walkMs: WALK, spawnGapMs: GAP } = WORDBIES;

const play = (...actions: WordbiesAction[]): WordbiesState =>
  actions.reduce(
    wordbiesReducer,
    // In the countdown, where GO can start the run.
    wordbiesReducer(initialWordbies(), {
      type: "countdown",
      mode: wordbiesMode("normal"),
    }),
  );

/** The sounds each action plays, in order, from a run started at 0 ms. */
function heard(...actions: WordbiesAction[]): string[][] {
  let state = play({ type: "start", at: 0 });

  return actions.map((action) => {
    const next = wordbiesReducer(state, action);
    const sounds = wordbiesSounds(state, next);

    state = next;

    return sounds;
  });
}

const spawn = (id: string, at: number): WordbiesAction => ({
  type: "spawn",
  round: round(id),
  at,
});
const ko = (hit: number, at: number): WordbiesAction => ({
  type: "answer",
  hit,
  given: "x",
  at,
});

describe("wordbiesSounds", () => {
  const playing = play({ type: "start", at: 0 });

  it("plays only the sounds in WORDBIES_RUN_SOUNDS, and each of them", () => {
    const over = { ...playing, phase: "gameOver" as const };
    const played = [
      ...wordbiesSounds(initialWordbies(), play()),
      ...wordbiesSounds({ ...play(), count: 1 }, { ...play(), count: 0 }),
      ...[1, 2, 3, 4].flatMap((combo) =>
        wordbiesSounds(playing, knockedOut(combo, 1_000, combo)),
      ),
      ...wordbiesSounds(playing, knockedOut(1, WALK / 2, 0)),
      ...wordbiesSounds(playing, { ...playing, wrongKey: 1 }),
      ...wordbiesSounds(playing, { ...playing, wave: 2 }),
      ...heard(
        spawn("a", 0),
        { type: "clock", at: WALK * WORDBIES.dangerFrom },
        { type: "clock", at: WALK },
      ).flat(),
      ...wordbiesSounds(playing, over),
      ...wordbiesSounds(playing, { ...over, newBest: true }),
    ];

    assert.deepEqual(new Set(WORDBIES_RUN_SOUNDS), new Set(played));
  });

  it("counts down 3, 2, 1, then GO", () => {
    const counting = wordbiesReducer(initialWordbies(), {
      type: "countdown",
      mode: wordbiesMode("normal"),
    });

    assert.deepEqual(wordbiesSounds(initialWordbies(), counting), ["count"]);
    assert.deepEqual(
      wordbiesSounds({ ...counting, count: 1 }, { ...counting, count: 0 }),
      ["go"],
    );
  });

  /** A run showing a knockout of Wordbie `id`, `walked` ms into its walk, at `combo`. */
  const knockedOut = (id: number, walked: number, combo: number) => ({
    ...playing,
    combo,
    fallen: [
      {
        wordbie: {
          id,
          round: round("night"),
          spawnAt: 0,
          walkMs: WALK,
          tagLevel: 0,
          showsAnswer: true,
          fillsIn: true,
        },
        at: walked,
        wrong: false,
      },
    ],
  });

  it("plays the coin a step higher for each knockout of a combo, staying on the top step", () => {
    assert.deepEqual(
      [1, 2, 3, 4, 5].map((combo) =>
        wordbiesSounds(playing, knockedOut(combo, 1_000, combo)),
      ),
      [["right"], ["rightX2"], ["rightX3"], ["rightX4"], ["rightX4"]],
    );
  });

  it("plays a coin for the knockout the reducer combos", () => {
    assert.deepEqual(
      heard(
        spawn("a", 0),
        spawn("b", GAP),
        ko(1, GAP + 200),
        ko(2, GAP + 700),
      ).slice(2),
      [["right"], ["rightX2"]],
    );
  });

  it("plays a duller coin on a +0 knockout, though the score stays the same", () => {
    // A first letter shows halfway through the walk.
    assert.deepEqual(wordbiesSounds(playing, knockedOut(1, WALK / 2, 0)), [
      "rightLate",
    ]);
    assert.deepEqual(heard(spawn("night", 0), ko(1, WALK / 2)).at(-1), [
      "rightLate",
    ]);
  });

  it("plays no coin again as a knockout's frames play out", () => {
    const one = knockedOut(1, 1_000, 1);

    assert.deepEqual(wordbiesSounds(one, { ...one, clockAt: 1_050 }), []);
  });

  it("buzzes and breaks a heart on a wrong pick, with no coin for the Wordbie it clears", () => {
    const picking = wordbiesReducer(
      wordbiesReducer(
        wordbiesReducer(initialWordbies(), {
          type: "countdown",
          mode: { pace: "normal", answerBy: "pick", letters: false },
        }),
        { type: "start", at: 0 },
      ),
      spawn("night", 0),
    );
    const wrong = wordbiesReducer(picking, {
      type: "answer",
      hit: null,
      given: "x",
      at: 1_000,
    });

    assert.deepEqual(wordbiesSounds(picking, wrong), ["miss", "heartBreak"]);
  });

  it("buzzes on a wrong answer, once per answer taken", () => {
    const wrong = (at: number): WordbiesAction => ({
      type: "answer",
      hit: null,
      given: "x",
      at,
    });

    assert.deepEqual(
      heard(spawn("a", 0), wrong(1_000), wrong(1_100)).slice(1),
      [
        ["miss"],
        // Still stunned: the answer isn't taken.
        [],
      ],
    );
  });

  it("groans once as a Wordbie gets close to Stik, then breaks the heart as it arrives", () => {
    const close = WALK * WORDBIES.dangerFrom;

    assert.deepEqual(
      heard(
        spawn("a", 0),
        { type: "clock", at: close - 1 },
        { type: "clock", at: close },
        { type: "clock", at: close + 50 },
        { type: "clock", at: WALK },
      ).slice(1),
      [[], ["groan"], [], ["heartBreak"]],
    );
  });

  it("groans once when two get close on the same beat", () => {
    const close = WALK * WORDBIES.dangerFrom;
    const walker = (id: number, spawnAt: number) => ({
      id,
      round: round("night"),
      spawnAt,
      walkMs: WALK,
      tagLevel: 0,
      showsAnswer: true,
      fillsIn: true,
    });
    const two = { ...playing, walking: [walker(1, 0), walker(2, 10)] };

    assert.deepEqual(wordbiesSounds(two, { ...two, clockAt: close + 10 }), [
      "groan",
    ]);
  });

  it("doesn't groan again for a close Wordbie when the run comes back from a pause", () => {
    const close = WALK * WORDBIES.dangerFrom;

    assert.deepEqual(
      heard(
        spawn("a", 0),
        { type: "clock", at: close },
        { type: "pause", at: close + 10 },
        { type: "resume", at: close + 60_000 },
        { type: "clock", at: close + 60_050 },
      ).slice(2),
      [[], [], []],
    );
  });

  it("plays stage clear as the next wave's band shows", () => {
    assert.deepEqual(wordbiesSounds(playing, { ...playing, wave: 2 }), [
      "stageClear",
    ]);
  });

  it("wins at game over on a new best, and loses otherwise", () => {
    const over = { ...playing, phase: "gameOver" as const, hearts: 0 };

    assert.deepEqual(wordbiesSounds(playing, { ...over, newBest: true }), [
      "win",
    ]);
    assert.deepEqual(wordbiesSounds(playing, over), ["lose"]);
  });

  it("waits for the save of a new best at game over, then wins", () => {
    const over = {
      ...playing,
      phase: "gameOver" as const,
      hearts: 0,
      beatsBest: true,
    };
    const saved = { ...over, save: "done" as const, newBest: true };

    assert.deepEqual(wordbiesSounds(playing, over), []);
    assert.deepEqual(wordbiesSounds(over, saved), ["win"]);
    assert.deepEqual(wordbiesSounds(saved, saved), []);
  });

  it("plays nothing on a first view or when nothing changed", () => {
    assert.deepEqual(wordbiesSounds(null, playing), []);
    assert.deepEqual(wordbiesSounds(playing, playing), []);
  });

  it("stays quiet as play again resets the run", () => {
    const over = {
      ...playing,
      phase: "gameOver" as const,
      wave: 3,
      score: 9,
      hearts: 0,
      hurtKey: WORDBIES.hearts,
      wrongKey: 4,
    };
    const again = wordbiesReducer(over, {
      type: "countdown",
      mode: wordbiesMode("normal"),
    });

    assert.equal(again.count, RULES.countdownFrom);
    assert.deepEqual(wordbiesSounds(over, again), ["count"]);
  });
});
