/**
 * Unit tests for the app's reading of what the premium route sent.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { premiumFromJson } from "./premium.ts";

const PLAN = {
  period: "yearly",
  until: "2027-12-27T12:00:00.000Z",
  store: "apple",
  renews: true,
};

describe("premiumFromJson", () => {
  it("reads whether premium shows and the account has it, with nothing more sent", () => {
    for (const premium of [true, false]) {
      assert.deepEqual(premiumFromJson({ onSale: true, premium }), {
        onSale: true,
        premium,
      });
    }
  });

  it("reads the plan and whether the trial was used", () => {
    const sent = { onSale: true, premium: true, trialUsed: true, plan: PLAN };

    assert.deepEqual(premiumFromJson(sent), sent);
  });

  it("leaves out fields a later server adds, and a plan it can't read", () => {
    const kept = { onSale: true, premium: true };

    assert.deepEqual(premiumFromJson({ ...kept, family: 4 }), kept);

    for (const plan of [
      null,
      "yearly",
      {},
      { ...PLAN, period: "weekly" },
      { ...PLAN, store: "amazon" },
      { ...PLAN, until: "soon" },
      { ...PLAN, renews: "yes" },
    ]) {
      assert.deepEqual(premiumFromJson({ ...kept, plan }), kept);
    }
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
      assert.equal(premiumFromJson(body), null);
    }
  });
});
