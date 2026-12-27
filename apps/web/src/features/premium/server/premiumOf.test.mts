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

const HAS = { onSale: true, premium: true };
const HAS_NOT = { onSale: true, premium: false };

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

    assert.deepEqual(await answer(row), HAS);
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

    assert.deepEqual(await answer(row), HAS);
  });

  it("answers no once it has run out, from its last moment on", async () => {
    for (const until of [EARLIER, NOW]) {
      assert.deepEqual(await answer({ ...KEPT, until }), HAS_NOT);
    }
  });

  it("answers no at once when refunded, with paid time left", async () => {
    assert.deepEqual(await answer({ ...KEPT, active: false }), HAS_NOT);
  });

  it("answers no for a guest, without reading any account", async () => {
    const read = premiumReader({
      onSale: () => true,
      readRow: () => assert.fail("a guest has no premium"),
    });

    assert.deepEqual(await read(null, NOW), HAS_NOT);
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
