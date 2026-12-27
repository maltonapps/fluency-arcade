/**
 * Unit tests for how premium's prices and dates read, in each interface
 * language's own way.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { planDateText, planPrices } from "./premiumOffer.ts";

/** Prices as they look: a no-break space reads as a space. */
const shown = (prices: ReturnType<typeof planPrices>) =>
  Object.values(prices).map((p) => p.replace(/[\u00a0\u202f]/g, " "));

describe("planPrices", () => {
  it("is the year, the year's price a month, and the month", () => {
    assert.deepEqual(shown(planPrices("en")), ["$29.99", "$2.50", "$4.99"]);
  });

  it("is written the language's own way", () => {
    assert.deepEqual(shown(planPrices("de")), ["29,99 $", "2,50 $", "4,99 $"]);
    assert.deepEqual(shown(planPrices("ko")), ["$29.99", "$2.50", "$4.99"]);
  });
});

describe("planDateText", () => {
  const until = "2027-12-27T12:00:00.000Z";

  it("is the day, month and year, written the language's own way", () => {
    assert.equal(planDateText(until, "en", "UTC"), "Dec 27, 2027");
    assert.equal(planDateText(until, "de", "UTC"), "27. Dez. 2027");
  });

  it("is the day in the time zone asked for", () => {
    const late = "2027-12-27T23:30:00.000Z";

    assert.equal(planDateText(late, "en", "UTC"), "Dec 27, 2027");
    assert.equal(planDateText(late, "en", "Asia/Seoul"), "Dec 28, 2027");
  });
});
