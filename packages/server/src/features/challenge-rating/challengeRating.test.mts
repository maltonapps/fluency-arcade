/**
 * Unit tests for challenge ratings: the tier seed and the Elo step.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  kFactor,
  ratingAfter,
  seedRating,
  tierRange,
} from "./challengeRating.ts";

describe("a challenge's seed", () => {
  const three = tierRange([{ tier: 2 }, { tier: 1 }, { tier: 3 }]);

  it("spreads a pack's three tiers evenly from 800 to 1600", () => {
    assert.deepEqual(
      [1, 2, 3].map((t) => seedRating(t, three)),
      [800, 1200, 1600],
    );
  });

  it("spreads only the tiers the pack has", () => {
    const two = tierRange([{ tier: 1 }, { tier: 2 }, { tier: 1 }]);

    assert.deepEqual(
      [1, 2].map((t) => seedRating(t, two)),
      [800, 1600],
    );
  });

  it("is the middle, 1200, in a pack of one tier", () => {
    assert.equal(seedRating(1, tierRange([{ tier: 1 }])), 1200);
  });
});

describe("K", () => {
  it("is 32 for the first 20 answers, 16 up to 100, then 8", () => {
    assert.deepEqual(
      [0, 19, 20, 99, 100, 5000].map(kFactor),
      [32, 32, 16, 16, 8, 8],
    );
  });
});

describe("the Elo step against a 1200 player", () => {
  const cases = [
    // rating, answers, outcome, after
    [1200, 0, "correct", 1184],
    [1200, 0, "wrong", 1216],
    [1200, 0, "timeout", 1216],
    [1200, 20, "correct", 1192],
    [1200, 20, "wrong", 1208],
    [1200, 100, "correct", 1196],
    [1200, 100, "timeout", 1204],
    // A hard challenge loses more to a right answer than it gains from a miss.
    [1600, 0, "correct", 1571],
    [1600, 0, "wrong", 1603],
    [800, 0, "correct", 797],
    [800, 0, "wrong", 829],
  ] as const;

  for (const [rating, answers, outcome, after] of cases) {
    it(`${String(rating)} after ${String(answers)} answers, ${outcome}: ${String(after)}`, () => {
      assert.equal(ratingAfter({ rating, answers }, 1200, outcome), after);
    });
  }
});

describe("the Elo step's clamp", () => {
  it("never rates a challenge above 2400", () => {
    assert.equal(
      ratingAfter({ rating: 2395, answers: 0 }, 2400, "wrong"),
      2400,
    );
  });

  it("never rates a challenge below 400", () => {
    assert.equal(ratingAfter({ rating: 410, answers: 0 }, 400, "correct"), 400);
  });
});
