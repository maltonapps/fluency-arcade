/**
 * How Dance-off's answers fit under the floor (#1251): the strip's room
 * and the step its sentence box and
 * tiles are drawn at (#1306). Plain values and functions
 * with no React; loadable by `node --test`.
 */

/** The strip's room at the sides: a shadow's, so the longest sentence's tiles fit two rows on a 320dp phone (#1306). */
export const STRIP_PAD = 4;

/**
 * Which of a few type sizes, largest first, to draw a text at: the first
 * whose unseen copy, laid out by React Native, is at most `most` tall, else
 * the smallest. Until every copy is laid out (`undefined`), the largest.
 */
export function firstFit(
  heights: readonly (number | undefined)[],
  most: number,
): number {
  if (heights.includes(undefined)) {
    return 0;
  }

  const fit = heights.findIndex((height = 0) => height <= most);

  return fit === -1 ? heights.length - 1 : fit;
}
