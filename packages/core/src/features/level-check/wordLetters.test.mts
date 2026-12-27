/**
 * Unit tests for how wide a level check tile takes its entry to be.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { wordLetters } from "./wordLetters.ts";

describe("wordLetters", () => {
  // Widths in Jua, over the type's size, measured in a browser; a letter counts as 0.53.
  const inFont = (text: string) => wordLetters(text) * 0.53;

  it("counts a long word as wide as Jua draws it or a little wider, never narrower", () => {
    for (const [word, width] of [
      ["malheureusement", 7.37],
      ["d'embarquement", 7.03],
      ["Vorstellungsgespräch", 9.35],
      ["Krankenschwester", 7.86],
      ["niebezpieczeństwo", 8.07],
      ["przygotowywać", 6.91],
      ["probablemente", 6.3],
      ["(temperature)", 6.11],
      ["いらっしゃいませ", 8],
      ["크리스마스", 3.95],
      ["자랑스럽다", 4.11],
      ["위험하다", 3.32],
    ] as const) {
      const counted = inFont(word);

      assert.ok(counted >= width, `${word}: ${String(counted)}`);
      assert.ok(counted < width * 1.12, `${word}: ${String(counted)}`);
    }
  });

  it("narrow letters count for less, wide letters and capitals for more", () => {
    assert.ok(wordLetters("ill") < wordLetters("non"));
    assert.ok(wordLetters("mwm") > wordLetters("non"));
    assert.ok(wordLetters("Non") > wordLetters("non"));
  });

  it("an entry counts its widest word, not the one with the most letters", () => {
    assert.equal(
      wordLetters("la porte d'embarquement"),
      wordLetters("d'embarquement"),
    );
    assert.equal(wordLetters("illi mwmw"), wordLetters("mwmw"));
  });

  it("a hyphenated word is one word", () => {
    assert.ok(wordLetters("petit-déjeuner") > wordLetters("déjeuner"));
  });

  it("an accent written as its own mark adds nothing", () => {
    assert.equal(wordLetters("mañana".normalize("NFD")), wordLetters("mañana"));
  });
});
