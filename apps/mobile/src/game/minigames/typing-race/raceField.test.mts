/**
 * Unit tests for reading Typing race's hidden input, whose text only grows:
 * what of it is new since the last finished word.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { freshText } from "./raceField.ts";

describe("the hidden input's fresh text", () => {
  it("is the word still being typed, with nothing used up", () => {
    assert.deepEqual(freshText("ho", 0), { fresh: "ho", used: 0 });
  });

  it("uses up a word once its space is typed", () => {
    assert.deepEqual(freshText("hola ", 0), { fresh: "hola ", used: 5 });
  });

  it("leaves out the words already used up", () => {
    assert.deepEqual(freshText("hola el", 5), { fresh: "el", used: 5 });
  });

  it("finishes each word once when keys arrive faster than the screen", () => {
    // "hola " was used up; two more keys arrive together.
    assert.deepEqual(freshText("hola el s", 5), { fresh: "el s", used: 8 });
  });

  it("brings no finished word back when the player deletes into it", () => {
    assert.deepEqual(freshText("hol", 5), { fresh: "", used: 3 });
  });

  it("uses up no word while a syllable is being built, so the word isn't lost", () => {
    // A Mac's Korean keyboard commits Space with the syllable: "국 ".
    const building = freshText("한국 ", 0, "국 ");

    assert.deepEqual(building, { fresh: "한국 ", used: 0 });
    assert.deepEqual(freshText("한국 ", building.used), {
      fresh: "한국 ",
      used: 3,
    });
  });
});
