import { graphemes } from "@fluency-arcade/core/lib/graphemes";

import { letterEms } from "./ems.ts";
import { widestPart } from "./pickFont.ts";

/** The steps a prompt and a row of options shrink by, as the website's (`useFitText.ts`), and a feedback band's word. */
const FIT_STEPS = [1, 0.85, 0.72, 0.6, 0.5] as const;

export const BAND_STEPS = [1, 0.85, 0.72, 0.6] as const;

/** A text's width in ems in the words font, estimated a little wide. */
export const textEms = (text: string) =>
  graphemes(text).reduce((w, g) => w + letterEms(g), 0);

/**
 * How much a desktop's text shrinks to keep one line `width` wide: the
 * largest step at which every one of `texts` does, or the smallest, where
 * they wrap. The steps are the website's, but the width is estimated a little
 * wide, as `pickFont`'s, so a text can be a step smaller than there.
 */
export const fitStep = (
  texts: readonly string[],
  font: number,
  width: number,
  steps: readonly number[] = FIT_STEPS,
): number => {
  const widest = Math.max(0, ...texts.map(textEms)) * font;

  return steps.find((step) => widest * step <= width) ?? Math.min(...steps);
};

/**
 * The type size `texts` share in buttons with `width` for their words, from
 * `font` down: by `fitStep`, and smaller still where a word is wider than its
 * line at the smallest step, so none is ever cut or broken.
 */
export const fitWords = (
  texts: readonly string[],
  font: number,
  width: number,
): number =>
  Math.min(
    font * fitStep(texts, font, width),
    ...texts.map((text) => width / widestPart(text, letterEms)),
  );
