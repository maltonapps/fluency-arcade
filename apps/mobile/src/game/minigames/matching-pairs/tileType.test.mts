/**
 * Unit tests for the type size of a Matching pairs tile in a browser at phone width (#1555).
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

import { textEms } from "../../../lib/fitStep.ts";
import { tileFont } from "./tileType.ts";

describe("tileFont", () => {
  it("keeps a short word at full size, its reading under it", () => {
    assert.equal(tileFont({ text: "환승하다" }, 375), 20);
    assert.equal(tileFont({ text: "公司", reading: "gōngsī" }, 375), 20);
  });

  it("wraps between words before it shrinks", () => {
    assert.ok(tileFont({ text: "older sister (said by a woman)" }, 375) >= 16);
  });

  it("keeps a lone Japanese word on one line", () => {
    const font = tileFont({ text: "電子レンジ", reading: "でんしレンジ" }, 320);

    assert.ok(textEms("電子レンジ") * font <= 72);
  });

  it("never goes under 11px, in any pack", async () => {
    for (const { id } of listPacks()) {
      for (const { target, base, reading } of askableWords(
        await loadPack(id),
      )) {
        for (const width of [375, 320]) {
          assert.ok(tileFont({ text: target, reading }, width) >= 11, target);
          assert.ok(tileFont({ text: base[0] ?? "" }, width) >= 11, base[0]);
        }
      }
    }
  });

  it("leaves the height of each line a reading takes", () => {
    const text = "to look for a word";
    const oneLine = tileFont({ text, reading: "か" }, 320);

    assert.ok(oneLine < tileFont({ text }, 320));
    assert.ok(tileFont({ text, reading: "ちゅうしゃじょう" }, 320) < oneLine);
  });
});
