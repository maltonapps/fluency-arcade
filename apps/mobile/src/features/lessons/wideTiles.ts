/**
 * The topics screen's tiles on a desktop (#1540), as plain values with no
 * React; loadable by `node --test`.
 */
import { longestWord } from "../../lib/pickFont.ts";
import type { Wide } from "../../lib/wideSize.ts";
import { BORDER } from "../../theme/theme.ts";

/** A tile's padding at the sides, and its shadow. */
export const WIDE_PADDING = 16;
export const WIDE_SHADOW = 6;

/** A topic's name: the website's size, and the smallest it shrinks to so its longest word stays whole. */
const NAME = { most: 16, least: 10 };

export const NAME_SPACING = 2;

/**
 * Five tiles across, or two on an upright tablet, as the website's: a
 * tile's width in whole pixels of a screen with `scale` of them to a point,
 * so a row never wraps early, the gap between two, and the size every name
 * is set at.
 */
export function wideTiles(
  { inside, upright }: Wide,
  scale: number,
  names: readonly string[],
): { tile: number; gap: number; name: number } {
  const across = upright ? 2 : 5;
  const gap = upright ? 16 : 20;
  const share = (inside - WIDE_SHADOW - (across - 1) * gap) / across;
  const tile = Math.floor(share * scale) / scale;
  const room = tile - 2 * (BORDER + WIDE_PADDING);
  let name = NAME.most;

  while (name > NAME.least && longestWord(names, name, NAME_SPACING) > room) {
    name -= 1;
  }

  return { tile, gap, name };
}
