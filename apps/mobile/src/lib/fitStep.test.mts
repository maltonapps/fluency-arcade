/**
 * Unit tests for the step a text too long for its line shrinks to (#1534).
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { drawnEms } from "../theme/readWordsFont.mts";
import { fitStep, textEms } from "./fitStep.ts";

describe("fitStep", () => {
  it("leaves a text that fits at its full size", () => {
    assert.equal(fitStep(["house"], 88, 800), 1);
  });

  it("takes the first of the website's steps at which the text keeps one line", () => {
    // Ten letters a whole em wide: 850 fits 88 * 0.85 each, not 88.
    assert.equal(fitStep(["語".repeat(10)], 88, 850), 0.85);
    assert.equal(fitStep(["語".repeat(10)], 88, 640), 0.72);
  });

  it("sizes a row by its longest text", () => {
    assert.equal(fitStep(["語", "語".repeat(10)], 26, 200), 0.72);
  });

  it("stops at the smallest step, where the text wraps", () => {
    assert.equal(fitStep(["語".repeat(100)], 88, 800), 0.5);
    assert.equal(fitStep(["語".repeat(100)], 28, 800, [1, 0.6]), 0.6);
  });
});

describe("textEms", () => {
  it("is never less than the words font draws, for real phrases", () => {
    for (const text of [
      "to look forward to",
      "Mmm, WOW",
      "안녕하세요",
      "dzień dobry",
    ]) {
      assert.ok(textEms(text) >= drawnEms(text), text);
    }
  });
});
