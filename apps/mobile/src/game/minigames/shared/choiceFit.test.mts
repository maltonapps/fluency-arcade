/**
 * Unit tests for four meanings side by side on a desktop (Road signs,
 * #1543): one type size, every word whole, with every pack's meanings.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  askableWords,
  listPacks,
  loadPack,
} from "@fluency-arcade/core/packs/index";

import { linesAt } from "../../../lib/pickFont.ts";
import { boardRoom, wideSize } from "../../../lib/wideSize.ts";
import { drawnEms } from "../../../theme/readWordsFont.mts";
import { choiceFit, WIDE_PICK } from "./choiceFit.ts";

const HEIGHT = 52;

/** An option's padding and edge, both sides. */
const EDGES = 24;

/** An option's width in a window: a quarter of the strip inside its padding, less the gaps. */
function optionIn(width: number, height: number) {
  const wide = wideSize(width, height);

  assert.ok(wide);

  return (boardRoom(wide) - 40 - 30) / 4;
}

const fontAt = (options: string[], width: number) =>
  choiceFit(options, { width, height: HEIGHT, fontScale: 1, look: WIDE_PICK })
    .font;

describe("choiceFit on a desktop", () => {
  it("is the website's 26 for short meanings, and one size for all four", () => {
    const width = optionIn(1280, 800);

    assert.equal(fontAt(["house", "dog", "cat", "sun"], width), 26);
    assert.ok(
      fontAt(["house", "to look forward to", "cat", "sun"], width) < 26,
    );
  });

  it("keeps every pack's meanings whole from 600 wide, and breaks a word only at 11", async () => {
    // A script without spaces wraps between its letters.
    const unspaced = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u;
    const meanings = new Set<string>();
    const wrong: string[] = [];

    for (const { id } of listPacks()) {
      for (const { base } of askableWords(await loadPack(id))) {
        base.forEach((meaning) => meanings.add(meaning));
      }
    }

    for (const width of [
      optionIn(600, 900),
      optionIn(620, 900),
      optionIn(768, 1024),
      optionIn(1024, 768),
    ]) {
      const room = width - EDGES;

      for (const meaning of meanings) {
        const font = fontAt([meaning], width);
        const whole =
          unspaced.test(meaning) ||
          meaning.split(" ").every((word) => drawnEms(word) * font <= room);
        const lines = linesAt(meaning, font, room);

        if (
          font < 11 ||
          (!whole && font > 11) ||
          lines * font * 1.2 > HEIGHT - 8
        ) {
          wrong.push(`${meaning} at ${String(font)} in ${String(room)}`);
        }
      }
    }

    assert.deepEqual(wrong, []);
  });
});
