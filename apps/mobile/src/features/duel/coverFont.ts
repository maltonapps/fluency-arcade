import { pickFont } from "../../lib/pickFont.ts";

/** A covering band's sizes: its label's line, the gap under it, its padding, and its word's largest type. */
export interface CoverSizes {
  label: number;
  gap: number;
  padX: number;
  padY: number;
  most: number;
}

/** A phone's, in points. */
export const COVER: CoverSizes = {
  label: 20,
  gap: 2,
  padX: 12,
  padY: 3,
  most: 22,
};

/** The type size of the word in a band that covers an answer row `width` by `height`, under its label: a whole sentence takes two lines. */
export const coverFont = (
  word: string,
  { width, height }: { width: number; height: number },
  { label, gap, padX, padY, most }: CoverSizes = COVER,
): number =>
  pickFont([word], {
    width: width - 2 * padX,
    height: height - label - gap - 2 * padY,
    // The row's height is fixed, so the band's text doesn't grow with the phone's.
    fontScale: 1,
    most,
    least: 10,
  });
