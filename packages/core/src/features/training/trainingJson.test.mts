/**
 * Unit tests for how the mobile app reads the training routes' answers
 * (#1463): each kind of set as the server sends it, past the ones a later
 * server may add, and nothing from an answer that doesn't read.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { TOPICS } from "../../packs/topics.ts";
import type { TrainingSet } from "./training.ts";
import {
  trainingFromJson,
  trainingTodayFromJson,
  trainingViewFromJson,
} from "./trainingJson.ts";

const DUE: TrainingSet = {
  reason: { kind: "due" },
  game: "multiple-choice",
  direction: null,
  itemIds: ["agua.water", "casa.house"],
  ms: 9000,
  right: ["agua.water"],
};
const TROUBLE: TrainingSet = {
  ...DUE,
  reason: { kind: "trouble" },
  game: "matching-pairs",
  right: [],
};
const TOPIC: TrainingSet = {
  ...DUE,
  reason: { kind: "topic", topic: TOPICS[0] },
  game: "gap-guard",
  right: null,
};
const WAY: TrainingSet = {
  ...DUE,
  reason: { kind: "way", way: "toTarget" },
  game: "word-strike",
  direction: "toTarget",
  right: null,
};
const NEW: TrainingSet = { ...DUE, reason: { kind: "new" }, right: null };

/** A value as it arrives over the wire. */
const sent = (value: unknown): unknown => JSON.parse(JSON.stringify(value));

describe("trainingFromJson", () => {
  it("reads a training with a set of every kind", () => {
    const training = {
      day: "2026-12-28",
      sets: [DUE, TROUBLE, TOPIC, WAY, NEW],
    };

    assert.deepEqual(trainingFromJson(sent(training)), {
      day: "2026-12-28",
      sets: [
        { ...DUE, place: 0 },
        { ...TROUBLE, place: 1 },
        { ...TOPIC, place: 2 },
        { ...WAY, place: 3 },
        { ...NEW, place: 4 },
      ],
    });
  });

  it("reads every way of answering a set can be about, and not listening", () => {
    const withWay = (way: string) =>
      trainingFromJson({
        day: "2026-12-28",
        sets: [{ ...WAY, reason: { kind: "way", way } }],
      });

    for (const way of ["toTarget", "toBase", "gap", "typing"]) {
      assert.deepEqual(withWay(way)?.sets.at(0)?.reason, { kind: "way", way });
    }

    assert.deepEqual(withWay("listening")?.sets, []);
  });

  it("leaves out a set this app can't play, and keeps the others' places in the training", () => {
    const odd: unknown[] = [
      null,
      { ...DUE, reason: { kind: "weather" } },
      { ...DUE, reason: { kind: "topic", topic: "weather on Mars" } },
      { ...DUE, game: "listening" },
      { ...DUE, direction: "sideways" },
      { ...DUE, itemIds: ["agua.water", 3] },
      { ...DUE, itemIds: [] },
      { ...DUE, ms: "9000" },
      { ...DUE, right: "agua.water" },
    ];

    for (const set of odd) {
      assert.deepEqual(
        trainingFromJson({ day: "2026-12-28", sets: [set, DUE] })?.sets,
        [{ ...DUE, place: 1 }],
        JSON.stringify(set),
      );
    }
  });

  it("reads nothing from an answer that isn't a training", () => {
    assert.equal(trainingFromJson(null), null);
    assert.equal(trainingFromJson({ sets: [DUE] }), null);
    assert.equal(trainingFromJson({ day: "2026-12-28" }), null);
  });
});

describe("trainingViewFromJson", () => {
  it("reads a training already started", () => {
    const view = {
      day: "2026-12-28",
      open: true,
      kept: [DUE, TOPIC],
      mixes: null,
    };

    assert.deepEqual(trainingViewFromJson(sent(view)), {
      ...view,
      kept: [
        { ...DUE, place: 0 },
        { ...TOPIC, place: 1 },
      ],
    });
  });

  it("reads what START would deal at each word level", () => {
    const view = { day: "2026-12-28", open: false, kept: null };

    assert.deepEqual(
      trainingViewFromJson(
        sent({ ...view, mixes: { 1: [TOPIC, NEW], 2: [TOPIC], 3: [] } }),
      ),
      {
        ...view,
        mixes: {
          1: [
            { ...TOPIC, place: 0 },
            { ...NEW, place: 1 },
          ],
          2: [{ ...TOPIC, place: 0 }],
          3: [],
        },
      },
    );
  });

  it("reads nothing with neither, or without a word level", () => {
    const base = { day: "2026-12-28", open: true };

    assert.equal(trainingViewFromJson({ ...base, kept: null }), null);
    assert.equal(
      trainingViewFromJson({ ...base, kept: null, mixes: { 1: [], 2: [] } }),
      null,
    );
    assert.equal(trainingViewFromJson({ day: "2026-12-28", kept: [] }), null);
    assert.equal(trainingViewFromJson("offline"), null);
  });
});

describe("trainingTodayFromJson", () => {
  it("reads whether today's is done and whether it is locked", () => {
    const today = { day: "2026-12-28", done: false, locked: true };

    assert.deepEqual(trainingTodayFromJson(sent(today)), today);
  });

  it("reads nothing when a part is missing", () => {
    assert.equal(
      trainingTodayFromJson({ day: "2026-12-28", done: true }),
      null,
    );
    assert.equal(trainingTodayFromJson({ done: true, locked: true }), null);
    assert.equal(trainingTodayFromJson(null), null);
  });
});
