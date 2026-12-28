/**
 * Unit tests for the app's daily training (#1463): the hub's card, what
 * `/training` shows before, during and after its sets, and going on with a
 * training left part way.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type { PlacedSet } from "@fluency-arcade/core/features/training/training";

import {
  leftView,
  trainingCardState,
  trainingStep,
  withResult,
} from "./trainingSteps.ts";

const DAY = "2026-12-28";
const set = (place: number, right: string[] | null = null): PlacedSet => ({
  reason: { kind: "due" },
  game: "multiple-choice",
  direction: null,
  itemIds: [`word${String(place)}`],
  ms: 1000,
  right,
  place,
});
const MIXES = { 1: [set(0)], 2: [set(0), set(1)], 3: [] };
const unstarted = { day: DAY, open: true, kept: null, mixes: MIXES };
const kept = (...sets: PlacedSet[]) => ({
  day: DAY,
  open: true,
  kept: sets,
  mixes: null,
});

describe("trainingCardState", () => {
  const onSale = { onSale: true, premium: false };
  const today = { day: DAY, done: false, locked: false };

  it("has no card while premium isn't on sale, or isn't known to be: DAILY stands alone", () => {
    assert.equal(
      trainingCardState({ onSale: false, premium: false }, today),
      null,
    );
    assert.equal(trainingCardState(undefined, undefined), null);
  });

  it("is a still frame until today's is read", () => {
    assert.equal(trainingCardState(onSale, undefined), "still");
  });

  it("is open for the free first training, and locked after it", () => {
    assert.equal(trainingCardState(onSale, today), "ready");
    assert.equal(
      trainingCardState(onSale, { ...today, locked: true }),
      "locked",
    );
  });

  it("is done once today's is finished", () => {
    assert.equal(trainingCardState(onSale, { ...today, done: true }), "done");
  });
});

describe("trainingStep", () => {
  it("opens on the start screen with the sets of the device's word level", () => {
    assert.deepEqual(trainingStep(unstarted, null, 2), {
      step: "start",
      open: true,
      sets: MIXES[2],
    });
  });

  it("shows a locked training's real sets, not open", () => {
    assert.deepEqual(trainingStep({ ...unstarted, open: false }, null, 1), {
      step: "start",
      open: false,
      sets: MIXES[1],
    });
  });

  it("has nothing to start when no set was dealt", () => {
    assert.deepEqual(trainingStep(unstarted, null, 3), {
      step: "start",
      open: true,
      sets: [],
    });
  });

  it("opens one started before, here or on the website, on the sets not finished", () => {
    assert.deepEqual(trainingStep(kept(set(0, []), set(1)), null, 1), {
      step: "start",
      open: true,
      sets: [set(1)],
    });
  });

  it("plays the first set not finished, under its place in the training as dealt", () => {
    const run = { day: DAY, sets: [set(0, ["word0"]), set(2), set(3)] };

    assert.deepEqual(trainingStep(unstarted, run, 1), {
      step: "set",
      day: DAY,
      set: set(2),
    });
  });

  it("ends once every set is finished, now or before", () => {
    const sets = [set(0, ["word0"]), set(1, [])];

    assert.deepEqual(trainingStep(unstarted, { day: DAY, sets }, 1), {
      step: "end",
      sets,
    });
    assert.deepEqual(trainingStep(kept(...sets), null, 1), {
      step: "end",
      sets,
    });
  });
});

describe("a training being played", () => {
  it("goes on with the next set once one has its result", () => {
    const run = withResult({ day: DAY, sets: [set(0), set(2)] }, 0, ["word0"]);

    assert.deepEqual(run.sets, [set(0, ["word0"]), set(2)]);
    assert.deepEqual(trainingStep(unstarted, run, 1), {
      step: "set",
      day: DAY,
      set: set(2),
    });
  });

  it("left part way, opens on the sets not finished, and is still open for a free account", () => {
    const run = { day: DAY, sets: [set(0, []), set(1)] };

    assert.deepEqual(trainingStep(leftView(run), null, 1), {
      step: "start",
      open: true,
      sets: [set(1)],
    });
  });
});
