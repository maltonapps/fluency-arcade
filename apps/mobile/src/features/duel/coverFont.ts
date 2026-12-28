import { pickFont } from "../../lib/pickFont.ts";

/** A covering band's label line, the gap under it and its padding, in points. */
export const COVER = { label: 20, gap: 2, padX: 12, padY: 3 } as const;

/** The type size of the word in a band that covers an answer row `width` by `height`, under its label: a whole sentence takes two lines. */
export const coverFont = (
  word: string,
  { width, height }: { width: number; height: number },
): number =>
  pickFont([word], {
    width: width - 2 * COVER.padX,
    height: height - COVER.label - COVER.gap - 2 * COVER.padY,
    // The row's height is fixed, so the band's text doesn't grow with the phone's.
    fontScale: 1,
    most: 22,
    least: 10,
  });
