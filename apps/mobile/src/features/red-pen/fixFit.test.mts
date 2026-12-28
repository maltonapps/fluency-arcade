/**
 * Unit tests for HARD's three fix options in the app's Red pen (#1453):
 * each whole in its button, with every pack's options on a 320dp phone.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { redPenGaps } from "@fluency-arcade/core/features/red-pen/redPenRounds";
import { graphemes } from "@fluency-arcade/core/lib/graphemes";
import { listPacks, loadPack } from "@fluency-arcade/core/packs/index";

import { ems } from "../../lib/ems.ts";
import { fixFit } from "./fixFit.ts";

/** A 320dp phone's answer row, inside its padding. */
const NARROW = { row: 296, gap: 8, height: 48, fontScale: 1 };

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

  it("keeps every word of every pack's options whole at 320", async () => {
    for (const { id } of listPacks()) {
      const pack = await loadPack(id);

      for (const { options } of redPenGaps(pack)) {
        const { font, widths } = fixFit(options, NARROW);

        options.forEach((option, i) => {
          // A script without spaces wraps between its letters.
          const words =
            /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u.test(
              option,
            )
              ? []
              : option.split(" ");

          for (const word of words) {
            assert.ok(
              sum(graphemes(word).map(ems)) * font <= widths[i] - 20,
              `${id}: ${options.join(" / ")} at ${String(font)}`,
            );
          }
        });
      }
    }
  });
});
