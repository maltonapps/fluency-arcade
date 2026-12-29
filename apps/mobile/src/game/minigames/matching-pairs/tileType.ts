import type { LangText } from "@fluency-arcade/core/game/types";

import { letterEms } from "../../../lib/ems.ts";
import { LEAST_FONT, textEms } from "../../../lib/fitStep.ts";
import { linesAt, pickFont } from "../../../lib/pickFont.ts";
import { boardRoom, type Wide } from "../../../lib/wideSize.ts";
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

/** The room a tile's words have in a browser, their largest type, and the height a line of a reading takes from them. */
interface TileRoom {
  width: number;
  height: number;
  most: number;
  readingLine: number;
}

/** A tile's room at phone width, on a screen `narrow` wide: three to a row. */
export const narrowTile = (narrow: number): TileRoom => ({
  width:
    (narrow - 2 * SIDES - (COLUMNS - 1) * GAP) / COLUMNS - 2 * (PAD + BORDER),
  height: WORDS_HEIGHT,
  most: TEXT,
  readingLine: TEXT * LINE,
});

/** A desktop's board, at the website's `--s: 1` (`.matchArea` and `.matchTile` in `game.module.css`): its padding, with the tiles' shadows, its gaps, and a tile's padding and type. */
export const WIDE = {
  area: { top: 18, right: 24, bottom: 24, left: 20 },
  gap: 14,
  padX: 10,
  padY: 6,
  text: 24,
  line: 1.15,
} as const;

/** Tiles on a full board. */
const TILES = 12;

/** What a desktop's page has over and under the tiles: BACK's bar, the score row, the fuse and the band. */
const AROUND = 210;

/** A reading's line on a desktop, where it is the browser's ruby. */
const RUBY_LINE = TILE_READING * 1.3;

/** Tiles to a row on a desktop layout: four, and three in a tablet's width. */
export const wideColumns = ({ desktop }: Wide) => (desktop ? 4 : COLUMNS);

/** A tile's room on a desktop layout, before the step; its height is estimated from the window's. */
export function wideTile(wide: Wide): TileRoom {
  const { area, gap, padX, padY, text } = WIDE;
  const columns = wideColumns(wide);
  const rows = TILES / columns;
  const across = boardRoom(wide) - area.left - area.right;
  const down = wide.tall - AROUND - area.top - area.bottom;

  return {
    width: (across - (columns - 1) * gap) / columns - 2 * (padX + BORDER),
    height: (down - (rows - 1) * gap) / rows - 2 * (padY + BORDER),
    most: text,
    readingLine: RUBY_LINE,
  };
}

/**
 * The type size of a tile's words in a browser, which can't shrink them
 * itself: they wrap between words, over the lines their reading takes, and a
 * lone word of a script with no spaces keeps one line where `LEAST_FONT`
 * allows it. A word too wide at that size breaks inside itself.
 */
export function tileFont(
  { text, reading }: Pick<LangText, "text" | "reading">,
  { width, height, most, readingLine }: TileRoom,
): number {
  const readingLines = reading ? linesAt(reading, TILE_READING, width) : 0;

  return pickFont(
    [text],
    {
      width,
      height: height - readingLines * readingLine,
      fontScale: 1,
      most,
      least: LEAST_FONT,
    },
    letterEms,
    textEms(text) * LEAST_FONT <= width,
  );
}
