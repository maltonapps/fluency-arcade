/**
 * Unit tests for how a Red pen sentence is set on the app's chalkboard
 * (#1453): its tiles' type size and rows, the right form over the wrong
 * tile, and the note's meaning, with every pack's sentences.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  chalked,
  redPenGaps,
  wrongFillings,
} from "@fluency-arcade/core/features/red-pen/redPenRounds";
import { graphemes } from "@fluency-arcade/core/lib/graphemes";
import { listPacks, loadPack } from "@fluency-arcade/core/packs/index";

import { ems } from "../../lib/ems.ts";
import { wideSize } from "../../lib/wideSize.ts";
import { BORDER } from "../../theme/theme.ts";
import { boardLayout } from "./boardLayout.ts";
import { formShift, noteFont, tileRows } from "./tileRows.ts";

const board = (width: number, height: number, screenHeight: number) =>
  boardLayout({ width, height, screenHeight, scale: 2, tablet: width > 500 });

/** A 320dp phone's board, a phone's, a tall phone's and a tablet's. */
const BOARDS = {
  narrow: board(320, 480, 640),
  phone: board(390, 560, 780),
  tall: board(411, 640, 890),
  tablet: board(712, 800, 1000),
  smallTablet: board(552, 760, 960),
};

/** A browser window's board, at the least height its scene can have. */
function desktop(width: number, screenHeight: number) {
  const wide = wideSize(width, screenHeight);

  assert.ok(wide);

  return boardLayout({
    width: wide.inside * wide.s - 2 * BORDER,
    height: 300,
    screenHeight,
    scale: 1,
    tablet: true,
    upright: wide.upright,
  });
}

/** The narrowest boards a desktop has: just over a phone's width, and either side of Stik having his own place beside it. */
const DESKTOPS = {
  low600: desktop(600, 500),
  tall600: desktop(600, 900),
  low620: desktop(620, 500),
  tall620: desktop(620, 900),
  low780: desktop(780, 500),
  low800: desktop(800, 500),
  low900: desktop(900, 720),
  low920: desktop(920, 720),
  wide1024: desktop(1024, 768),
};
const texts = (rows: ReturnType<typeof tileRows>["rows"]) =>
  rows.map((row) => row.map((tile) => tile.text));

describe("tileRows", () => {
  it("sets a short sentence full size on one row", () => {
    const { font, rows } = tileRows(["I", "am", "here."], BOARDS.phone, 1);

    assert.equal(font, 20);
    assert.deepEqual(texts(rows), [["I", "am", "here."]]);
  });

  it("wraps to the next row, each tile keeping its place in the sentence", () => {
    const { rows } = tileRows(
      ["Look", "both", "ways", "before", "you", "cross", "the", "street."],
      BOARDS.narrow,
      1,
    );

    assert.ok(rows.length > 1 && rows.length <= 3);
    assert.deepEqual(
      rows.flat().map((tile) => tile.index),
      [0, 1, 2, 3, 4, 5, 6, 7],
    );
  });

  it("steps the type down until the sentence fits its rows", () => {
    // Four tiles of 200 at full size, one to a row; at 0.7 of it, still one: the last step holds.
    const long = "abcdefghijklmnop";
    const { font } = tileRows([long, long, long, long], BOARDS.narrow, 1);

    assert.equal(font, 14);
    // Three tiles of about 150 are two to a row at full size already.
    const word = "abcdefghijkl";

    assert.equal(tileRows([word, word, word], BOARDS.phone, 1).font, 20);
  });

  it("takes the first step down that fits", () => {
    // 167 wide at 20 is one to a row of 330; at 18, 153 is two.
    const word = "aaaaaaaaaaaaa";

    assert.deepEqual(
      [4, 3].map((n) => {
        const { font, rows } = tileRows(
          Array.from({ length: n }, () => word),
          BOARDS.phone,
          1,
        );

        return [font, rows.length];
      }),
      [
        [18, 2],
        [20, 3],
      ],
    );
  });

  it("grows with the phone's own text size only while the sentence fits", () => {
    assert.equal(tileRows(["I", "am", "here."], BOARDS.phone, 1.3).font, 26);

    const long = ["Vorstellungsgespräch", "bei", "einer", "Firma."];
    const { font, rows } = tileRows(long, BOARDS.narrow, 2);

    assert.ok(rows.length <= 3);
    assert.ok(font < 40);
  });

  it("fits every pack's sentences in the board's rows with no word wider than one, whatever the filling", async () => {
    for (const { id } of listPacks()) {
      const pack = await loadPack(id);

      for (const gap of redPenGaps(pack)) {
        for (const filling of [gap.answer, ...wrongFillings(gap)]) {
          for (const [name, at] of Object.entries({ ...BOARDS, ...DESKTOPS })) {
            const { tiles } = chalked(gap, filling);
            const { rows } = tileRows(tiles, at, 1);
            const what = `${id} ${name}: ${tiles.join("|")}`;

            assert.ok(rows.length <= at.rows, what);
            assert.ok(
              rows.every(
                (row) =>
                  row.reduce((w, tile) => w + tile.width, 0) +
                    8 * (row.length - 1) <=
                  // A sum of many widths, so rounded.
                  at.roomWidth + 0.01,
              ),
              what,
            );
          }
        }
      }
    }
  });
});

describe("formShift", () => {
  it("leaves the right form over the middle of its tile where the board has room", () => {
    const { rows } = tileRows(["I", "is", "here."], BOARDS.phone, 1);

    assert.equal(formShift("am", rows[0], 1, BOARDS.phone), 0);
  });

  it("moves a form that would run off the board back inside it", () => {
    const tiles = ["Wetter", "ist", "ein", "guter", "Tag."];
    const { rows } = tileRows(tiles, BOARDS.narrow, 1);

    assert.ok(formShift("Vorstellungsgespräch", rows[0], 0, BOARDS.narrow) > 0);

    const [last] = tileRows(
      ["Das", "ist", "das", "Wetter"],
      BOARDS.narrow,
      1,
    ).rows;

    assert.ok(
      formShift("Vorstellungsgespräch", last, last.length - 1, BOARDS.narrow) <
        0,
    );
  });
});

/** The lines a meaning takes on the narrow note at this size, wrapped word by word, or letter by letter in a script without spaces. */
function linesAt(meaning: string, font: number): number {
  const room = (BOARDS.narrow.roomWidth - 24) / font;
  const parts = / /.test(meaning)
    ? meaning.split(" ").map((word) => `${word} `)
    : graphemes(meaning);
  let [lines, used] = [1, 0];

  for (const part of parts) {
    const wide = graphemes(part.trim()).reduce(
      (w, letter) => w + ems(letter),
      0,
    );

    if (used + wide > room) {
      lines += 1;
      used = 0;
    }

    used += wide + (part.endsWith(" ") ? ems(" ") : 0);
  }

  return lines;
}

describe("noteFont", () => {
  it("is full size for a short meaning", () => {
    assert.equal(noteFont("I am here.", BOARDS.phone, 1), 14);
    assert.equal(noteFont("I am here.", BOARDS.tablet, 1), 17);
  });

  it("keeps every pack's longest meaning readable in the note's two lines at 320", async () => {
    for (const { id } of listPacks()) {
      const pack = await loadPack(id);

      for (const { translation } of redPenGaps(pack)) {
        const font = noteFont(translation, BOARDS.narrow, 1);

        assert.ok(
          font >= 9 && linesAt(translation, font) <= 2,
          `${id}: ${translation} at ${String(font)}`,
        );
      }
    }
  });

  it("keeps every pack's meaning readable on every desktop's note", async () => {
    for (const { id } of listPacks()) {
      for (const { translation } of redPenGaps(await loadPack(id))) {
        for (const [name, at] of Object.entries(DESKTOPS)) {
          const font = noteFont(translation, at, 1);

          assert.ok(font >= 11, `${id} ${name}: ${translation}`);
        }
      }
    }
  });
});
