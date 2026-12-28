/**
 * Unit tests for daily training's rules (#1436): who may play, what is left,
 * and a set's result from its rounds.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  mayTrain,
  rightAtLast,
  setResult,
  setsLeft,
  trainingDone,
  trainingMinutes,
  type TrainingSet,
} from "./training.ts";

const set = (over: Partial<TrainingSet> = {}): TrainingSet => ({
  reason: { kind: "due" },
  game: "multiple-choice",
  direction: null,
  itemIds: ["a", "b", "c"],
  ms: 60_000,
  right: null,
  ...over,
});

const round = (itemId: string, outcome: "correct" | "wrong" | "timeout") => ({
  itemId,
  outcome,
});

describe("mayTrain", () => {
  it("is open with premium, for the first training, and for one started today", () => {
    assert.ok(mayTrain({ premium: true, startedToday: false, trained: true }));
    assert.ok(
      mayTrain({ premium: false, startedToday: false, trained: false }),
    );
    assert.ok(mayTrain({ premium: false, startedToday: true, trained: true }));
  });

  it("is locked for a free player's second training", () => {
    assert.ok(
      !mayTrain({ premium: false, startedToday: false, trained: true }),
    );
  });
});

describe("setResult", () => {
  const asked = { game: "multiple-choice", direction: null } as const;

  it("is the words right the first time they were asked", () => {
    assert.deepEqual(
      setResult(set(), {
        ...asked,
        rounds: [
          round("a", "correct"),
          round("b", "wrong"),
          round("c", "correct"),
        ],
      }),
      ["a", "c"],
    );
  });

  it("is none while a word is still to be asked", () => {
    assert.equal(
      setResult(set(), {
        ...asked,
        rounds: [round("a", "correct"), round("b", "wrong")],
      }),
      null,
    );
  });

  it("keeps a Matching pairs word open until it is paired or its board runs out", () => {
    const pairs = set({ game: "matching-pairs" });
    const played = { game: "matching-pairs", direction: null } as const;
    const rounds = [
      round("a", "wrong"),
      round("b", "correct"),
      round("c", "timeout"),
    ];

    assert.equal(setResult(pairs, { ...played, rounds }), null);
    assert.deepEqual(
      setResult(pairs, {
        ...played,
        rounds: [...rounds, round("a", "correct")],
      }),
      ["b"],
    );
  });

  it("is none for another game, direction or word", () => {
    const rounds = ["a", "b", "c"].map((id) => round(id, "correct"));

    assert.equal(
      setResult(set(), { game: "word-strike", direction: null, rounds }),
      null,
    );
    assert.equal(
      setResult(set({ game: "word-strike", direction: "toTarget" }), {
        game: "word-strike",
        direction: "toBase",
        rounds,
      }),
      null,
    );
    assert.equal(
      setResult(set(), {
        ...asked,
        rounds: [...rounds, round("z", "correct")],
      }),
      null,
    );
  });
});

describe("a training part way", () => {
  const done = set({ right: ["a"] });

  it("has the unfinished sets left, and is done with none", () => {
    assert.deepEqual(setsLeft([done, set()]), [set()]);
    assert.ok(!trainingDone([done, set()]));
    assert.ok(trainingDone([done, done]));
    assert.ok(!trainingDone([]));
  });

  it("says about how long the sets take, in whole minutes, at least one", () => {
    assert.equal(trainingMinutes([set({ ms: 590_000 })]), 10);
    assert.equal(trainingMinutes([set({ ms: 10_000 })]), 1);
  });
});

describe("rightAtLast", () => {
  it("is TROUBLE WORDS' words right this time", () => {
    assert.deepEqual(
      rightAtLast([
        set({ right: ["a"] }),
        set({ reason: { kind: "trouble" }, right: ["b", "c"] }),
      ]),
      ["b", "c"],
    );
    assert.deepEqual(rightAtLast([set({ right: ["a"] })]), []);
  });
});
