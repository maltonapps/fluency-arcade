/**
 * Unit tests for which features the premium screen lists: the finished ones,
 * in the list's order.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { finishedFeatures } from "./premiumFeatures.ts";

describe("finishedFeatures", () => {
  it("lists nothing while nothing is finished", () => {
    assert.deepEqual(finishedFeatures([{ id: "noAds", finished: false }]), []);
  });

  it("lists the finished ones only, in order", () => {
    assert.deepEqual(
      finishedFeatures([
        { id: "noAds", finished: true },
        { id: "dailyTraining", finished: false },
        { id: "fullerStats", finished: true },
      ]),
      ["noAds", "fullerStats"],
    );
  });
});
