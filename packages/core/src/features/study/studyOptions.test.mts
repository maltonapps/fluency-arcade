/**
 * Unit tests for the study screen's options board (#1090): stepping a row's
 * value past the greyed ones, BOTH falling back for a drill, and SIZE.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { HISTORY_LIMITS } from "../../config/game.ts";
import {
  directionOpen,
  dueHandOff,
  openingWay,
  sessionSize,
  sizeMax,
  sizeMin,
  stepValue,
} from "./studyOptions.ts";

describe("stepValue", () => {
  const values = ["a", "b", "c", "d"] as const;
  const all = () => true;

  it("moves to the next value, and back", () => {
    assert.equal(stepValue(values, "b", 1, all), "c");
    assert.equal(stepValue(values, "b", -1, all), "a");
  });

  it("wraps around at either end", () => {
    assert.equal(stepValue(values, "d", 1, all), "a");
    assert.equal(stepValue(values, "a", -1, all), "d");
  });

  it("skips the greyed values", () => {
    const open = (v: string) => v !== "c" && v !== "d";

    assert.equal(stepValue(values, "b", 1, open), "a");
    assert.equal(stepValue(values, "a", -1, open), "b");
  });

  it("stays put when no other value is open", () => {
    assert.equal(
      stepValue(values, "b", 1, (v) => v === "b"),
      "b",
    );
    assert.equal(
      stepValue(values, "b", 1, () => false),
      "b",
    );
  });
});

describe("directionOpen", () => {
  it("opens BOTH for Flashcards only", () => {
    assert.equal(directionOpen("both", "flashcards"), true);
    assert.equal(directionOpen("both", "word-strike"), false);
    assert.equal(directionOpen("both", "gap-guard"), false);
  });

  it("opens either single direction for every type", () => {
    assert.equal(directionOpen("toBase", "word-strike"), true);
    assert.equal(directionOpen("toTarget", "flashcards"), true);
  });
});

describe("sessionSize", () => {
  it("opens at 10, cut to the deck's count", () => {
    assert.equal(sessionSize(null, 12, false, "flashcards"), 10);
    assert.equal(sessionSize(null, 7, false, "flashcards"), 7);
  });

  it("opens at all of them from a game over", () => {
    assert.equal(sessionSize(null, 12, true, "flashcards"), 12);
  });

  it("keeps the size chosen, cut to the count", () => {
    assert.equal(sessionSize(3, 12, true, "flashcards"), 3);
    assert.equal(sessionSize(30, 12, false, "flashcards"), 12);
  });

  it("is never more than a session can keep, however big the deck", () => {
    const { maxRounds } = HISTORY_LIMITS;

    assert.equal(sizeMax(maxRounds - 1), maxRounds - 1);
    assert.equal(sizeMax(maxRounds), maxRounds);
    assert.equal(sizeMax(maxRounds + 1), maxRounds);
    assert.equal(sessionSize(null, 1045, true, "flashcards"), maxRounds);
    assert.equal(sessionSize(1045, 1045, false, "flashcards"), maxRounds);
  });

  it("is 0 for an empty deck", () => {
    assert.equal(sessionSize(null, 0, false, "flashcards"), 0);
    assert.equal(sessionSize(4, 0, false, "word-strike"), 0);
  });

  it("deals a drill at least the words its practice duel needs", () => {
    assert.equal(sizeMin("word-strike", 12), 5);
    assert.equal(sizeMin("flashcards", 12), 1);
    assert.equal(sessionSize(2, 12, false, "matching-pairs"), 5);
    assert.equal(sessionSize(2, 12, false, "flashcards"), 2);
  });
});

describe("openingWay", () => {
  it("keeps the remembered way while it has cards due", () => {
    assert.equal(
      openingWay("toTarget", { toTarget: 3, toBase: 5 }),
      "toTarget",
    );
  });

  it("opens on the other way when only it has cards due", () => {
    assert.equal(openingWay("toTarget", { toTarget: 0, toBase: 3 }), "toBase");
    assert.equal(openingWay("toBase", { toTarget: 2, toBase: 0 }), "toTarget");
  });

  it("keeps the remembered way when nothing is due", () => {
    assert.equal(openingWay("toBase", { toTarget: 0, toBase: 0 }), "toBase");
  });
});

describe("dueHandOff", () => {
  it("hands study mode BOTH, and the direction PRACTISE N DUE picked for a drill to fall back to", () => {
    for (const kind of ["toBase", "toTarget"] as const) {
      assert.deepEqual(dueHandOff(kind), { direction: kind, both: "both" });
    }
  });

  it("hands BOTH for Gap Guard's and Matching pairs' misses too, leaving the single direction as it was", () => {
    for (const kind of ["gap", "matching"] as const) {
      assert.deepEqual(dueHandOff(kind), { direction: null, both: "both" });
    }
  });
});
