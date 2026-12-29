/**
 * Unit tests for the type size of a Matching pairs tile in a browser: at phone width (#1555) and on a desktop (#1537).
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
import { wideSize } from "../../../lib/wideSize.ts";
import { drawnEms } from "../../../theme/readWordsFont.mts";
import { narrowTile, tileFont, wideColumns, wideTile } from "./tileType.ts";

describe("tileFont", () => {
  it("keeps a short word at full size, its reading under it", () => {
    assert.equal(tileFont({ text: "환승하다" }, narrowTile(375)), 20);
    assert.equal(
      tileFont({ text: "公司", reading: "gōngsī" }, narrowTile(375)),
      20,
    );
  });

  it("wraps between words before it shrinks", () => {
    assert.ok(
      tileFont({ text: "older sister (said by a woman)" }, narrowTile(375)) >=
        16,
    );
  });

  it("keeps a lone Japanese word on one line", () => {
    const font = tileFont(
      { text: "電子レンジ", reading: "でんしレンジ" },
      narrowTile(320),
    );

    assert.ok(textEms("電子レンジ") * font <= 72);
  });

  it("never goes under 11px, in any pack", async () => {
    for (const { id } of listPacks()) {
      for (const { target, base, reading } of askableWords(
        await loadPack(id),
      )) {
        for (const width of [375, 320]) {
          assert.ok(
            tileFont({ text: target, reading }, narrowTile(width)) >= 11,
            target,
          );
          assert.ok(
            tileFont({ text: base[0] ?? "" }, narrowTile(width)) >= 11,
            base[0],
          );
        }
      }
    }
  });

  it("leaves the height of each line a reading takes", () => {
    const text = "to look for a word";
    const oneLine = tileFont({ text, reading: "か" }, narrowTile(320));

    assert.ok(oneLine < tileFont({ text }, narrowTile(320)));
    assert.ok(
      tileFont({ text, reading: "ちゅうしゃじょう" }, narrowTile(320)) <
        oneLine,
    );
  });
});

/** A duel's desktop sizes in a window known to have them. */
const duelIn = (width: number, height: number) =>
  wideSize(width, height, "duel") ?? assert.fail("too narrow");

describe("a desktop's board", () => {
  it("is four across from 1200 wide, and three on a tablet, as the website's", () => {
    assert.equal(wideColumns(duelIn(1280, 800)), 4);
    assert.equal(wideColumns(duelIn(1199, 800)), 3);
    assert.equal(wideColumns(duelIn(768, 1024)), 3);
  });

  it("sets a short word at the website's 24", () => {
    for (const window of [duelIn(1280, 800), duelIn(1024, 768)]) {
      assert.equal(tileFont({ text: "환승하다" }, wideTile(window)), 24);
      assert.equal(
        tileFont({ text: "公司", reading: "gōngsī" }, wideTile(window)),
        24,
      );
    }
  });

  it("breaks no word of any pack, at any width", async () => {
    const windows = [
      duelIn(600, 800),
      duelIn(620, 800),
      duelIn(768, 1024),
      duelIn(1024, 768),
      duelIn(1280, 800),
    ];

    for (const { id } of listPacks()) {
      for (const { target, base } of askableWords(await loadPack(id))) {
        for (const window of windows) {
          const room = wideTile(window);

          for (const text of [target, base[0] ?? ""]) {
            const font = tileFont({ text }, room);
            const words = text
              .split(" ")
              .filter(
                (word) => !/[\p{sc=Han}\p{sc=Hira}\p{sc=Kana}]/u.test(word),
              );

            assert.ok(font >= 11, text);
            assert.ok(
              words.every((word) => drawnEms(word) * font <= room.width),
              `${id}: ${text}`,
            );
          }
        }
      }
    }
  });
});
