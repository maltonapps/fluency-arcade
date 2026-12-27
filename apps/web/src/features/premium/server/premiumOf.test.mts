/**
 * Unit tests for the one answer to "does this account have premium?", with
 * the switch and the table's read stubbed.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { premiumReader, type PremiumRow, premiumShows } from "./premiumOf.ts";

const NOW = new Date("2026-12-27T12:00:00Z");
const LATER = new Date("2027-01-03T12:00:00Z");
const EARLIER = new Date("2026-12-26T12:00:00Z");

/** An active yearly subscription, as the table keeps it. */
const KEPT: PremiumRow = {
  userId: "u1",
  active: true,
  until: LATER,
  plan: "yearly",
  store: "web",
  renews: true,
  trial: "used",
  heardAt: EARLIER,
};

/** What the account "u1" is told, with `row` kept for it. */
const answer = (row: PremiumRow | null, onSale = true) =>
  premiumReader({
    onSale: () => onSale,
    readRow: (userId) => Promise.resolve(userId === "u1" ? row : null),
  })("u1", NOW);

const PLAN = {
  period: "yearly",
  until: "2027-01-03T12:00:00.000Z",
  store: "web",
  renews: true,
};
const HAS = { onSale: true, premium: true, trialUsed: true, plan: PLAN };
const CANCELLED = { ...HAS, plan: { ...PLAN, renews: false } };
const HAD = { onSale: true, premium: false, trialUsed: true };
const HAS_NOT = { onSale: true, premium: false, trialUsed: false };

describe("premiumReader", () => {
  it("answers no for an account that never had a subscription", async () => {
    assert.deepEqual(await answer(null), HAS_NOT);
  });

  it("answers yes on a free trial", async () => {
    const row = {
      ...KEPT,
      renews: true,
      trial: "on" as const,
    };

    assert.deepEqual(await answer(row), HAS);
  });

  it("answers yes on a trial cancelled before it ends", async () => {
    const row = {
      ...KEPT,
      renews: false,
      trial: "on" as const,
    };

    assert.deepEqual(await answer(row), CANCELLED);
  });

  it("answers yes on an active subscription", async () => {
    const row = {
      ...KEPT,
      renews: true,
      trial: "used" as const,
    };

    assert.deepEqual(await answer(row), HAS);
  });

  it("answers yes on a cancelled subscription still paid for", async () => {
    const row = {
      ...KEPT,
      renews: false,
      trial: "used" as const,
    };

    assert.deepEqual(await answer(row), CANCELLED);
  });

  it("answers no once it has run out, from its last moment on", async () => {
    for (const until of [EARLIER, NOW]) {
      assert.deepEqual(await answer({ ...KEPT, until }), HAD);
    }
  });

  it("answers no at once when refunded, with paid time left", async () => {
    assert.deepEqual(await answer({ ...KEPT, active: false }), HAD);
  });

  it("says the trial is unused for a subscription bought without one, once it is over", async () => {
    const row = { ...KEPT, trial: "unused" as const, until: EARLIER };

    assert.deepEqual(await answer(row), HAS_NOT);
  });

  it("tells the plan's price period and store, and nothing else the row keeps", async () => {
    const row = {
      ...KEPT,
      plan: "monthly" as const,
      store: "google" as const,
      // A later column with the store's own ids must not go out by itself.
      customerId: "cus_1",
    };
    const { plan, ...rest } = await answer(row);

    assert.deepEqual(plan, { ...PLAN, period: "monthly", store: "google" });
    assert.deepEqual(Object.keys(rest).sort(), [
      "onSale",
      "premium",
      "trialUsed",
    ]);
  });

  it("answers no for a guest, without reading any account", async () => {
    const read = premiumReader({
      onSale: () => true,
      readRow: () => assert.fail("a guest has no premium"),
    });

    assert.deepEqual(await read(null, NOW), { onSale: true, premium: false });
  });

  it("answers no with the switch off, active subscription or not", async () => {
    assert.deepEqual(await answer(KEPT, false), {
      onSale: false,
      premium: false,
    });
  });
});

describe("premiumShows", () => {
  it("hides premium only on the live site before it goes on sale", () => {
    assert.equal(premiumShows(false, true), false);
    assert.equal(premiumShows(false, false), true);
    assert.equal(premiumShows(true, true), true);
    assert.equal(premiumShows(true, false), true);
  });
});
