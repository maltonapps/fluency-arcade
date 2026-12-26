/**
 * The type a scene's three difficulties share (#1391). Plain values and a
 * function with no React; loadable by `node --test`.
 */
import { pickPixelFont } from "../../lib/pickFont.ts";

const NAME = { most: 16, least: 12 } as const;

/** The switch's usual spacing at its full size; none on a smaller one, or DIFFICILE doesn't fit a 320dp phone. */
const spacingAt = (font: number) => (font === NAME.most ? 2 : 0);

/** The type at which each name stays whole in its share of a switch `width` wide inside. */
export function difficultyType(
  names: readonly string[],
  width: number,
  fontScale: number,
): { fontSize: number; letterSpacing: number } {
  const fontSize =
    pickPixelFont(
      names,
      { ...NAME, width: width / names.length, height: Infinity, fontScale },
      spacingAt,
    ) ?? NAME.least;

  return { fontSize, letterSpacing: spacingAt(fontSize) };
}
