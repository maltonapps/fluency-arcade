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

/** The website's over Sentence building's strip (`.bandCover` in `game.module.css`), and in a low window. */
export const WIDE_COVER: CoverSizes = {
  label: 22,
  gap: 8,
  padX: 20,
  padY: 8,
  most: 30,
};
export const LOW_COVER: CoverSizes = {
  label: 18,
  gap: 8,
  padX: 12,
  padY: 4,
  most: 30,
};

/** `sizes` over a row only as tall as its answers, `height` inside its edge (Red pen's): the least room round the words, and between them where the word needs it, so a sentence keeps its size. */
export function overAnswers(sizes: CoverSizes, height: number): CoverSizes {
  const padY = Math.min(2, sizes.padY);
  const spare = height - sizes.label - 2 * padY - sizes.most * 1.2;

  return { ...sizes, padY, gap: Math.max(2, Math.min(sizes.gap, spare)) };
}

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
