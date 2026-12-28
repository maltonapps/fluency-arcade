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

/**
 * A letter's width in ems, closer than `ems`, which takes every Latin letter
 * as 0.55: that gives thin letters and marks too much, which adds up over a
 * row of tiles, and wide ones too little, which cuts a word in a narrow
 * button. Rounded up from the words font.
 */
export const letterEms = (g: string) =>
  /[il.,:;'’!¡I ]/.test(g) ? 0.35 : /[mw\p{Lu}]/u.test(g) ? 0.7 : ems(g);
