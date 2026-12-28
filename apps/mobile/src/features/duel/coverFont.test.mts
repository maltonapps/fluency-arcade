/**
 * Unit tests for the word of a band that covers a game's answer row (Red
 * pen, #1453), with every pack's sentences on a 320dp phone.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { redPenGaps } from "@fluency-arcade/core/features/red-pen/redPenRounds";
import { listPacks, loadPack } from "@fluency-arcade/core/packs/index";
import { GAP_MARKER } from "@fluency-arcade/core/packs/types";

import { coverFont } from "./coverFont.ts";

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
});
