/**
 * Unit tests for the word of a band that covers a game's answer row (Red
 * pen, #1453), with every pack's sentences on a 320dp phone.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { redPenGaps } from "@fluency-arcade/core/features/red-pen/redPenRounds";
import {
  buildableGaps,
  fullSentence,
} from "@fluency-arcade/core/game/minigames/sentence-building/sentenceBuildingRounds";
import { listPacks, loadPack } from "@fluency-arcade/core/packs/index";
import { GAP_MARKER } from "@fluency-arcade/core/packs/types";

import { coverFont, LOW_COVER, WIDE_COVER } from "./coverFont.ts";

describe("coverFont", () => {
  it("draws a short word full size", () => {
    assert.equal(coverFont("좋아요!", { width: 320, height: 64 }), 22);
  });

  it("keeps every pack's longest right sentence readable and whole at 320", async () => {
    for (const { id } of listPacks()) {
      const pack = await loadPack(id);

      for (const { sentence, answer } of redPenGaps(pack)) {
        const text = sentence.replace(GAP_MARKER, answer);
        const font = coverFont(text, { width: 320, height: 64 });

        assert.ok(font >= 11, `${id}: ${text} at ${String(font)}`);
      }
    }
  });

  it("is the website's 30 over a desktop's strip, and keeps every pack's sentences whole from 600 wide", async () => {
    // The strips of `sentenceType.ts`, at their narrowest.
    const strips = [
      { row: { width: 552, height: 146 }, sizes: WIDE_COVER },
      { row: { width: 552, height: 104 }, sizes: LOW_COVER },
    ];

    assert.equal(coverFont("좋아요!", strips[0].row, WIDE_COVER), 30);

    for (const { id } of listPacks()) {
      for (const gap of buildableGaps(await loadPack(id))) {
        for (const { row, sizes } of strips) {
          const font = coverFont(fullSentence(gap), row, sizes);

          assert.ok(font >= 14, `${id}: ${gap.id} at ${String(font)}`);
        }
      }
    }
  });
});
