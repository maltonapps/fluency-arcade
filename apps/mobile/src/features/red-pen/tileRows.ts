/**
 * How a Red pen sentence is set on the app's chalkboard (#1453), worked out
 * before it is drawn so nothing jumps: its tiles' type size and rows, where
 * the right form goes over the wrong tile, and the note's type size. Plain
 * functions with no React; loadable by `node --test`.
 */
import { graphemes } from "@fluency-arcade/core/lib/graphemes";

import { ems } from "../../lib/ems.ts";
import { pickFont } from "../../lib/pickFont.ts";
import { type BoardLayout, NOTE } from "./boardLayout.ts";

/** A tile's padding each side, its least width, the gap to the next one, and its line height over its type size. */
export const TILE = { padX: 12, minWidth: 44, gap: 8, line: 1.15 } as const;

/** Parts of the full type size tried until a sentence fits its rows; the last keeps a long word readable (the web's). */
const STEPS = [1, 0.9, 0.8, 0.7] as const;

/** The right form's type size and its padding each side. */
export const FORM = { font: 16, padX: 5 } as const;

/** The least the note's meaning is set at, in points. */
const NOTE_LEAST = 9;

/**
 * A letter's width in ems, closer than `ems`, which takes every Latin letter
 * as 0.55: a row of eight tiles adds up what it gives thin letters and
 * marks too much, and wide ones too little. Rounded up from the words font.
 */
const letterEms = (g: string) =>
  /[il.,:;'’!¡I ]/.test(g) ? 0.35 : /[mw\p{Lu}]/u.test(g) ? 0.7 : ems(g);

const emsOf = (text: string) =>
  graphemes(text).reduce((w, g) => w + letterEms(g), 0);

/** A tile in its row: its text, its place in the sentence and its estimated width, a little wide. */
interface RowTile {
  text: string;
  index: number;
  width: number;
}

/** The tiles, each with its width in ems, in rows of `room` points, as many to a row as fit. */
function wrapped(
  tiles: readonly { text: string; wide: number }[],
  font: number,
  room: number,
): RowTile[][] {
  const rows: RowTile[][] = [];
  let used = 0;

  tiles.forEach(({ text, wide }, index) => {
    const width = Math.max(TILE.minWidth, wide * font + 2 * TILE.padX);
    const row = rows.at(-1);

    if (row && used + TILE.gap + width <= room) {
      row.push({ text, index, width });
      used += TILE.gap + width;
    } else {
      rows.push([{ text, index, width }]);
      used = width;
    }
  });

  return rows;
}

/**
 * The type size in points a sentence's tiles are drawn at, and their rows:
 * the largest of the steps at which they fit the board's rows, each word
 * whole. The phone's own text size (`fontScale`) makes it larger only while
 * it still fits.
 */
export function tileRows(
  tiles: readonly string[],
  {
    roomWidth,
    rows: most,
    tileFont,
    tileHeight,
  }: Pick<BoardLayout, "roomWidth" | "rows" | "tileFont" | "tileHeight">,
  fontScale: number,
): { font: number; rows: RowTile[][] } {
  const measured = tiles.map((text) => ({ text, wide: emsOf(text) }));
  const set = (font: number) => ({
    font,
    rows: wrapped(measured, font, roomWidth),
  });

  for (const scale of [fontScale, 1]) {
    for (const step of STEPS) {
      const { font, rows } = set(tileFont * step * scale);

      if (
        rows.length <= most &&
        font * TILE.line <= tileHeight &&
        rows.flat().every((tile) => tile.width <= roomWidth)
      ) {
        return { font, rows };
      }
    }
  }

  return set(tileFont * STEPS[STEPS.length - 1]);
}

/** How far the right form over a row's tile moves sideways from its middle, so a long one over a short tile stays on the slate. */
export function formShift(
  form: string,
  row: readonly RowTile[],
  place: number,
  { roomWidth, pad }: Pick<BoardLayout, "roomWidth" | "pad">,
): number {
  const half = (emsOf(form) * FORM.font) / 2 + FORM.padX;
  const across = (tiles: readonly RowTile[]) =>
    tiles.reduce((w, tile) => w + tile.width + TILE.gap, 0);
  const start = (roomWidth - (across(row) - TILE.gap)) / 2;
  const middle = start + across(row.slice(0, place)) + row[place].width / 2;

  return (
    Math.min(roomWidth + pad - half, Math.max(half - pad, middle)) - middle
  );
}

/** The type size of the meaning on the note, whole in its two lines at any text size of the phone's. */
export const noteFont = (
  meaning: string,
  {
    roomWidth,
    noteFont: most,
    noteLine,
    noteMax,
  }: Pick<BoardLayout, "roomWidth" | "noteFont" | "noteLine" | "noteMax">,
  fontScale: number,
): number =>
  pickFont([meaning], {
    width: roomWidth * noteMax - 2 * (NOTE.padX + NOTE.border),
    // A point short, so three lines of small type don't pass for two.
    height: 2 * noteLine - 1,
    fontScale,
    most,
    least: NOTE_LEAST / fontScale,
  });
