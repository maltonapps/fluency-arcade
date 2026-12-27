/**
 * Unit tests for how wide an ARCADE tile takes a game's name to be.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { nameLetters } from "./nameLetters.ts";

describe("nameLetters", () => {
  it("counts a one-word name's letters", () => {
    assert.equal(nameLetters("Buchstabensuppe"), 15);
  });

  it("takes the longest word of a name that can wrap", () => {
    assert.equal(nameLetters("Course à l'avalanche"), 11);
    assert.equal(nameLetters("Red pen"), 3);
  });

  it("counts accented letters once", () => {
    assert.equal(nameLetters("Ticketbüro"), 10);
  });

  it("counts a full-width character as wide as its size", () => {
    assert.equal(Math.round(nameLetters("ロードサイン") * 0.6), 6);
    assert.equal(Math.round(nameLetters("눈사태 달리기") * 0.6), 3);
  });
});
