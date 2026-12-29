/**
 * Unit tests for HARD's three fix options in the app's Red pen (#1453):
 * each whole in its button, with every pack's options on a 320dp phone.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { redPenGaps } from "@fluency-arcade/core/features/red-pen/redPenRounds";
import { listPacks, loadPack } from "@fluency-arcade/core/packs/index";

import { drawnEms } from "../../theme/readWordsFont.mts";
import { fixFit, wideFix } from "./fixFit.ts";

/** A 320dp phone's answer row, inside its padding. */
const NARROW = { row: 296, gap: 8, height: 48, fontScale: 1 };

/** A button's padding and edge, both sides: 6 and 4 points each. */
const EDGES = 20;

/** A script without spaces wraps between its letters. */
const UNSPACED = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u;

const sum = (values: readonly number[]) => values.reduce((a, b) => a + b, 0);

describe("fixFit", () => {
  it("gives short options a third of the row each, at full size", () => {
    const { font, widths } = fixFit(["am", "is", "are"], NARROW);

    assert.equal(font, 20);
    assert.equal(new Set(widths).size, 1);
  });

  it("gives a long word more of the row than the short ones beside it", () => {
    const { font, widths } = fixFit(
      ["Wetter", "Vorstellungsgespräch", "Hund"],
      NARROW,
    );

    assert.ok(widths[1] > widths[0] && widths[0] >= 48 && widths[2] >= 48);
    assert.ok(font >= 9);
    assert.ok(Math.abs(sum(widths) + 2 * NARROW.gap - NARROW.row) < 1);
  });

  it("keeps every word of every pack's options whole on narrow phones and with larger text", async () => {
    const cut = new Set<string>();

    for (const { id } of listPacks()) {
      for (const { options } of redPenGaps(await loadPack(id))) {
        for (const phone of [320, 360, 390]) {
          for (const fontScale of [1, 1.3]) {
            const { font, widths } = fixFit(options, {
              ...NARROW,
              row: phone - 24,
              fontScale,
            });

            options.forEach((option, i) => {
              for (const word of UNSPACED.test(option)
                ? []
                : option.split(" ")) {
                if (drawnEms(word) * font * fontScale > widths[i] - EDGES) {
                  cut.add(`${id} ${word} at ${String(phone)}`);
                }
              }
            });
          }
        }
      }
    }

    assert.deepEqual([...cut], []);
  });

  it("keeps every pack's options whole and at 11 or more on a desktop's row, 640 wide at most", async () => {
    for (const { id } of listPacks()) {
      for (const { options } of redPenGaps(await loadPack(id))) {
        // A 600px window's strip, and the most of a big screen's, drawn at twice the size.
        for (const [row, s] of [
          [512, 1],
          [640, 1],
          [640, 2],
        ]) {
          const { font, widths } = fixFit(options, {
            ...wideFix(s),
            row,
          });

          assert.ok(font >= 11, `${id}: ${options.join(" ")}`);

          for (const [i, option] of options.entries()) {
            for (const word of UNSPACED.test(option) ? [] : option.split(" ")) {
              assert.ok(
                drawnEms(word) * font <= widths[i] - 24 * s,
                `${id}: ${word} in ${String(row)}`,
              );
            }
          }
        }
      }
    }
  });
});
