/** Japanese and Chinese letters and their marks (。、ー！？), which the system's font draws a whole em wide. */
const FULL_WIDTH =
  /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\u3000-\u30ff\uff01-\uff60]/u;

/**
 * A letter's width in ems, from the words font (Jua): Latin letters and `_`
 * are about half an em, Hangul 0.87, and kana and hanzi, drawn by the
 * system's fallback font, a whole em. Rounded up so the estimate is wide.
 */
export const ems = (grapheme: string) =>
  /\p{Script=Hangul}/u.test(grapheme)
    ? 0.9
    : FULL_WIDTH.test(grapheme)
      ? 1
      : 0.55;
