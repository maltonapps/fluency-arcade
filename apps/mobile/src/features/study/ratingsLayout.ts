/**
 * How the four ratings stand under a flashcard (#1391). Plain values and a
 * function with no React; loadable by `node --test`.
 */
import { pickPixelFont } from "../../lib/pickFont.ts";
import { BORDER } from "../../theme/theme.ts";

/** Between the ratings, and a rating's padding at the sides. */
export const RATINGS_GAP = 10;
export const RATING_PAD = 4;

/** A rating's name, and the smallest it shrinks to so the longest stays whole. */
const NAME = { most: 14, least: 12 } as const;

/** The website's desktop sizes: the largest name, and the gap between the ratings. */
export const WIDE_RATINGS = { most: 18, gap: 16 } as const;

export const NAME_SPACING = 1;

/**
 * The type size the four names share in a row `width` wide, and whether
 * they stand in two rows of two, at the full size, as the longest doesn't
 * fit one row even at the smallest.
 */
export function ratingsLayout(
  names: readonly string[],
  width: number,
  fontScale: number,
  { most, gap }: { most: number; gap: number } = {
    most: NAME.most,
    gap: RATINGS_GAP,
  },
): { fontSize: number; twoRows: boolean } {
  const rating = (width - (names.length - 1) * gap) / names.length;
  const fontSize = pickPixelFont(
    names,
    {
      most,
      least: NAME.least,
      width: rating - 2 * (BORDER + RATING_PAD),
      // A name of several words may take more lines.
      height: Infinity,
      fontScale,
    },
    () => NAME_SPACING,
  );

  return { fontSize: fontSize ?? most, twoRows: fontSize === null };
}
