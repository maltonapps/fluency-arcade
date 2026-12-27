/**
 * Unit tests for the app's check of what the premium route sent.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { isPremium } from "./premium.ts";

describe("isPremium", () => {
  it("takes the route's answer, with fields a later server adds", () => {
    assert.equal(isPremium({ onSale: true, premium: false }), true);
    assert.equal(isPremium({ onSale: true, premium: true, plan: "x" }), true);
  });

  it("refuses anything else", () => {
    for (const body of [
      null,
      "premium",
      {},
      { premium: true },
      { onSale: true },
      { onSale: true, premium: "yes" },
      { onSale: 1, premium: true },
    ]) {
      assert.equal(isPremium(body), false);
    }
  });
});
