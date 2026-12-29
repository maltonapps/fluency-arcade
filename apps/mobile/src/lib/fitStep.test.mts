/**
 * Unit tests for the step a text too long for its line shrinks to (#1534).
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  askableGaps,
  askableWords,
  listPacks,
  loadPack,
} from "@fluency-arcade/core/packs/index";

import { drawnEms } from "../theme/readWordsFont.mts";
import { fitStep, fitWords, LEAST_FONT, textEms } from "./fitStep.ts";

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

describe("fitWords", () => {
  it("shrinks texts by the website's steps, as fitStep", () => {
    assert.equal(fitWords(["house", "hill"], 24, 147), 24);
    assert.equal(fitWords(["choice (selection)"], 24, 147), 24 * 0.6);
  });

  it("shrinks past the last step where a word is wider than its line, but never under 11px, where it breaks", () => {
    const word = "Vorstellungsgespräch";

    assert.ok(fitWords([word], 24, 122) < 12);
    assert.equal(fitWords([word], 24, 90), LEAST_FONT);
    assert.equal(fitWords(["ちゅうしゃじょう".repeat(2)], 16, 90), LEAST_FONT);
  });

  it("lets a script with no spaces wrap instead", () => {
    assert.equal(fitWords(["語".repeat(20)], 24, 120), 12);
  });

  it("keeps every word of every pack whole in a phone's answers, at 320 and 375 wide", async () => {
    for (const { id } of listPacks()) {
      const pack = await loadPack(id);
      const answers = [
        ...askableGaps(pack).flatMap((gap) => gap.options),
        ...askableWords(pack).flatMap((word) => [word.target, ...word.base]),
      ];

      for (const width of [120, 147]) {
        for (const answer of answers) {
          const font = fitWords([answer], 24, width);

          for (const word of answer.split(" ")) {
            // The system's font draws a kana or hanzi a whole em wide, and breaks between any two.
            if (
              !/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u.test(
                word,
              )
            ) {
              assert.ok(drawnEms(word) * font <= width, `${id}: ${answer}`);
            }
          }
        }
      }
    }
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
