/**
 * Unit tests for the type size a few texts share (#1251, #1342).
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { PICK_FONT } from "../game/minigames/listening/answerRoom.ts";
import { longestWord, pickFont } from "./pickFont.ts";

describe("pickFont", () => {
  /** A 320dp phone's option, inside its padding and edges. */
  const narrow = { width: 121, height: 68, fontScale: 1, ...PICK_FONT };

  it("is the full 20 when every meaning is short", () => {
    assert.equal(pickFont(["dog", "house", "to eat", "red"], narrow), 20);
  });

  it("shrinks all four to the longest meaning, still readable at 320dp", () => {
    const font = pickFont(
      ["dog", "older brother (said by a woman)", "red", "cat"],
      narrow,
    );

    assert.ok(font >= 12 && font < 20, String(font));
  });

  it("keeps a long word whole rather than breaking it between its letters", () => {
    // 14 letters at 0.55 em each fit 121 only up to 15.
    assert.equal(pickFont(["representative", "a", "b", "c"], narrow), 15);
  });

  it("wraps Japanese, which has no spaces, between its characters", () => {
    assert.equal(
      pickFont(["ショッピングモール", "犬", "猫", "赤"], narrow),
      20,
    );
  });

  it("stays on one line where the option has the height of one", () => {
    const low = { width: 170, height: 30, fontScale: 1, ...PICK_FONT };

    // 20 letters are 11 ems: 15 a line.
    assert.equal(pickFont(["to go out for a walk", "a", "b", "c"], low), 15);
  });

  it("counts the phone's own text size, so larger text still fits", () => {
    const large = pickFont(["representative", "a", "b", "c"], {
      ...narrow,
      fontScale: 1.5,
    });

    assert.equal(large, 10);
  });

  it("draws a lesson's prompt big, and its longest one no smaller than its least", () => {
    const prompt = {
      width: 240,
      height: 116,
      fontScale: 1,
      most: 48,
      least: 16,
    };

    assert.equal(pickFont(["밥"], prompt), 48);
    // 20 letters are 11 ems: 21 a letter's size on 240.
    assert.equal(pickFont(["das Vorstellungsgespräch"], prompt), 21);
    assert.equal(pickFont(["a".repeat(60)], prompt), 16);
  });
});

describe("longestWord", () => {
  /** A scene's name on its STORY card, by the width its longest word has in the font. */
  const longest = (...names: string[]) => longestWord(names, 14, 1);

  it("has room for the longest word of every base language, with little to spare", () => {
    for (const [name, drawn] of [
      ["AT THE RESTAURANT", 94.4],
      ["AN DER BUSHALTESTELLE", 132.2],
      ["EN EL RESTAURANTE", 103.9],
      ["AU RESTAURANT", 94.4],
      ["W RESTAURACJI", 100.4],
      ["レストランで", 90],
      // Android breaks Korean between any two syllables, so the whole name.
      ["버스 정류장에서", 108.8],
      ["在公交车站", 75],
    ] as const) {
      const width = longest("CAFÉ", name);

      assert.ok(width >= drawn && width < drawn + 3, `${name}: ${width}`);
    }
  });
});
