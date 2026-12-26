/**
 * Unit tests for what a player types into Ticket office's answer boxes.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type { NumberKind } from "../../types.ts";
import { answeredDigits, typedDigits } from "./typedDigits.ts";

describe("typedDigits", () => {
  /** What the boxes hold once `keys` are typed one by one, each added to what they held. */
  const typeKeys = (keys: string, kind: NumberKind) =>
    Array.from(keys).reduce((held, key) => typedDigits(held + key, kind), "");

  it("counts full-width digits (a Japanese keyboard's) as their ASCII ones", () => {
    assert.equal(typedDigits("１５４５", "time"), "1545");
  });

  it("drops letters and spaces", () => {
    assert.equal(typedDigits("1 5a45", "time"), "1545");
    assert.equal(typedDigits("1 23", "price"), "123");
    assert.equal(typedDigits("abc", "time"), "");
  });

  it("keeps only as many digits as the boxes take", () => {
    assert.equal(typedDigits("12345", "date"), "1234");
    assert.equal(typedDigits("１２３４５６７８", "price"), "1234567");
  });

  it("puts a 0 before a single digit its separator follows, typed or pasted", () => {
    for (const [keys, kind, digits] of [
      ["3:30", "time", "0330"],
      ["03:30", "time", "0330"],
      ["15:45", "time", "1545"],
      ["0330", "time", "0330"],
      ["8/10", "date", "0810"],
      ["08/10", "date", "0810"],
      ["10/8", "date", "108"],
      ["8/1/", "date", "0801"],
      ["0810", "date", "0810"],
    ] as const) {
      assert.equal(typeKeys(keys, kind), digits, `${keys} typed`);
      assert.equal(typedDigits(keys, kind), digits, `${keys} pasted`);
    }
  });

  it("shows the 0 as soon as the separator is typed", () => {
    assert.equal(typedDigits("3:", "time"), "03");
  });

  it("takes the separator full-width, as a keyboard's near one, or as a pack writes it", () => {
    for (const typed of [
      "３：３０",
      "3：30",
      "3.30",
      "3-30",
      "3;30",
      "3 : 30",
      "3・30",
      "3時30分",
      "3시 30분",
    ]) {
      assert.equal(typedDigits(typed, "time"), "0330", typed);
      assert.equal(typeKeys(typed, "time"), "0330", typed);
    }

    assert.equal(typedDigits("８／１０", "date"), "0810");
  });

  it("reads a second separator in a row, or one with no digit before it, as nothing more", () => {
    assert.equal(typeKeys("3::30", "time"), "0330");
    assert.equal(typeKeys("15::45", "time"), "1545");
    assert.equal(typeKeys(":", "time"), "");
    assert.equal(typeKeys(":3:30", "time"), "0330");
  });

  it("takes digits back one at a time, the 0 too", () => {
    assert.equal(typedDigits("033", "time"), "033");
    assert.equal(typedDigits("03", "time"), "03");
    assert.equal(typedDigits("0", "time"), "0");
    assert.equal(typedDigits("", "time"), "");
  });

  it("drops the separators of a sum, a price or a count, with no 0 added", () => {
    assert.equal(typeKeys("3,000", "price"), "3000");
    assert.equal(typedDigits("１,２3", "price"), "123");
    assert.equal(typedDigits("1 2.3", "sum"), "123");
    assert.equal(typedDigits("3:", "count"), "3");
  });
});

describe("answeredDigits", () => {
  it("counts a date's one digit in the second pair as that number", () => {
    assert.equal(answeredDigits("108", "date"), "1008");
    assert.equal(answeredDigits("081", "date"), "0801");
  });

  it("leaves every other answer as typed", () => {
    assert.equal(answeredDigits("1008", "date"), "1008");
    assert.equal(answeredDigits("10", "date"), "10");
    assert.equal(answeredDigits("8", "date"), "8");
    assert.equal(answeredDigits("033", "time"), "033");
    assert.equal(answeredDigits("108", "price"), "108");
    assert.equal(answeredDigits("108", "sum"), "108");
  });
});
