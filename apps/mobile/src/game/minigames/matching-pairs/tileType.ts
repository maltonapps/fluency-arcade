import type { LangText } from "@fluency-arcade/core/game/types";

import { letterEms } from "../../../lib/ems.ts";
import { LEAST_FONT, textEms } from "../../../lib/fitStep.ts";
import { linesAt, pickFont } from "../../../lib/pickFont.ts";
import { BORDER } from "../../../theme/theme.ts";

/** Tiles to a row: a full board is four rows of three. */
export const COLUMNS = 3;

/** The gap between tiles, and the room at the board's sides. */
export const GAP = 10;
export const SIDES = 12;

/** A tile's padding, and the height its words have on the shortest screen. */
export const PAD = 6;
const WORDS_HEIGHT = 84;

/** A tile's type at its largest, and its line's height over its size. */
export const TEXT = 20;
export const LINE = 1.2;

/** A reading's type in a browser: the size of the website's, above its word. */
export const TILE_READING = 11;

/**
 * The type size of a tile's words in a browser `narrow` wide, which can't
 * shrink them itself: they wrap between words, over the lines their reading
 * takes, and a lone word of a script with no spaces keeps one line where
 * `LEAST_FONT` allows it. A word too wide at that size breaks inside itself.
 */
export function tileFont(
  { text, reading }: Pick<LangText, "text" | "reading">,
  narrow: number,
): number {
  const width =
    (narrow - 2 * SIDES - (COLUMNS - 1) * GAP) / COLUMNS - 2 * (PAD + BORDER);
  const readingLines = reading ? linesAt(reading, TILE_READING, width) : 0;

  return pickFont(
    [text],
    {
      width,
      height: WORDS_HEIGHT - readingLines * TEXT * LINE,
      fontScale: 1,
      most: TEXT,
      least: LEAST_FONT,
    },
    letterEms,
    textEms(text) * LEAST_FONT <= width,
  );
}
