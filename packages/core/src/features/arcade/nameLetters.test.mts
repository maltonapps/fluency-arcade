/**
 * Unit tests for how wide an ARCADE tile takes a game's name to be.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { nameLetters, wordLetters } from "./nameLetters.ts";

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

describe("wordLetters", () => {
  // Widths in Jua, over the type's size, measured in a browser; a letter counts as 0.53.
  const inFont = (text: string) => wordLetters(text) * 0.53;

  it("no long word is counted narrower than Jua draws it", () => {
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
    ] as const) {
      const counted = inFont(word);

      assert.ok(counted >= width, `${word}: ${String(counted)}`);
      assert.ok(counted < width * 1.3, `${word}: ${String(counted)}`);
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
