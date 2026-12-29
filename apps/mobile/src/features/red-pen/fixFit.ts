import { graphemes } from "@fluency-arcade/core/lib/graphemes";

import { letterEms } from "../../lib/ems.ts";
import { LEAST_FONT } from "../../lib/fitStep.ts";
import { pickFont } from "../../lib/pickFont.ts";
import { ANSWER_SIZES, BORDER } from "../../theme/theme.ts";

/** The options' type size at its largest and its smallest, in points. */
const FONT = { most: 20, least: 9 } as const;

/** From this size a third of the row each is enough; under it a long word takes room from the short ones. */
const READABLE = 12;

/** An option's padding and edge, both sides (`ChoiceButton`). */
const EDGES = 2 * (6 + BORDER);

/** A desktop's row at the window's step `s`, in pixels on screen: the website's options are 20 at most and 640 across at every step, their height, gap, padding and edge at the step. */
export const wideFix = (s: number) => ({
  gap: ANSWER_SIZES.tablet.gap * s,
  height: ANSWER_SIZES.tablet.height * s,
  edges: 2 * (8 + BORDER) * s,
  least: LEAST_FONT,
  fontScale: 1,
});

/** The least part of the row an option takes, in ems, so a short one keeps its tap size. */
const LEAST_PART = 4;

const longestWord = (option: string) =>
  Math.max(
    LEAST_PART,
    ...option
      .split(" ")
      .map((word) =>
        graphemes(word).reduce((w, letter) => w + letterEms(letter), 0),
      ),
  );

/**
 * HARD's three fix options side by side in a `row` (#1453): the width of
 * each and the type size they share, every word whole. A long word (German's
 * Vorstellungsgespräch) doesn't fit a third of a narrow phone at a size to
 * read, so there each option's width follows its longest word.
 */
export function fixFit(
  options: readonly string[],
  {
    row,
    gap,
    height,
    fontScale,
    edges = EDGES,
    least = FONT.least,
  }: {
    row: number;
    gap: number;
    height: number;
    fontScale: number;
    edges?: number;
    least?: number;
  },
): { height: number; font: number; widths: number[] } {
  const room = row - (options.length - 1) * gap;
  const at = (widths: number[]) => ({
    height,
    widths,
    font: Math.min(
      ...options.map((option, i) =>
        pickFont(
          [option],
          {
            width: widths[i] - edges,
            height: height - 2 * BORDER,
            fontScale,
            most: FONT.most,
            least: least / fontScale,
          },
          letterEms,
        ),
      ),
    ),
  });
  const even = at(options.map(() => room / options.length));

  if (even.font * fontScale >= READABLE) {
    return even;
  }

  const parts = options.map(longestWord);
  const total = parts.reduce((sum, part) => sum + part, 0);
  const words = room - options.length * edges;
  const uneven = at(parts.map((part) => edges + (words * part) / total));

  return uneven.font > even.font ? uneven : even;
}

/** `fixFit` for a desktop's row, `row` wide before the window's step `s`, in the sizes to draw at before it. */
export function wideFixFit(
  options: readonly string[],
  row: number,
  s: number,
): ReturnType<typeof fixFit> {
  const { height, font, widths } = fixFit(options, {
    row: row * s,
    ...wideFix(s),
  });

  return {
    height: height / s,
    font: font / s,
    widths: widths.map((width) => width / s),
  };
}
