import { graphemes } from "@fluency-arcade/core/lib/graphemes";

import { ems, letterEms } from "./ems.ts";

/** A line's height over its type size. */
const LINE = 1.2;

/** Scripts written without spaces, which wrap between any two characters. */
const UNSPACED = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u;

/** The pixel font's figures and signs that aren't a capital's width, in ems. */
const PIXEL_SIGNS: Partial<Record<string, number>> = {
  " ": 0.2,
  "1": 0.427,
  ":": 0.25,
  "/": 0.55,
  "%": 0.877,
};

/** A capital's or figure's width in ems in the pixel font (Pixelify Sans Bold), rounded up: wider than the words font's letters. A letter it lacks is drawn by the system's font, up to a whole em. */
const pixelEms = (grapheme: string) =>
  PIXEL_SIGNS[grapheme] ??
  (/[IÍ]/.test(grapheme)
    ? 0.427
    : /[MW]/.test(grapheme)
      ? 0.78
      : /[\p{Script=Latin}\d]/u.test(grapheme)
        ? 0.604
        : 1);

/** The width of one line of text in the bold pixel font, estimated a little wide. */
export const pixelWidth = (
  text: string,
  font: number,
  spacing: number,
): number =>
  graphemes(text).reduce((w, g) => w + pixelEms(g) * font + spacing, 0);

/** How a text is set: each character's width in ems, and whether a word stays whole in a script with no spaces too. */
type Setting = { emsOf: (grapheme: string) => number; whole: boolean };

/** The text's parts a line can't break inside: its words, or each character of a script with no spaces. */
const unbreakable = (text: string, { emsOf, whole }: Setting) =>
  text.split(" ").flatMap((word) =>
    (!whole && UNSPACED.test(word) ? graphemes(word) : [word]).map(
      (part, i) => ({
        width: graphemes(part).reduce((w, g) => w + emsOf(g), 0),
        spaced: i === 0,
      }),
    ),
  );

/** The width in ems of the widest part of `text` a line can't break inside. */
export const widestPart = (
  text: string,
  emsOf: (grapheme: string) => number,
): number =>
  Math.max(
    ...unbreakable(text, { emsOf, whole: false }).map((part) => part.width),
  );

/** The lines `text` wraps to in a line `room` ems wide; none (null) when a word is wider than the line. */
function linesOf(text: string, room: number, setting: Setting): number | null {
  let lines = 1;
  let used = 0;

  for (const { width, spaced } of unbreakable(text, setting)) {
    if (width > room) {
      return null;
    }

    const next = used + (spaced && used > 0 ? setting.emsOf(" ") : 0) + width;

    if (next > room) {
      lines += 1;
      used = width;
    } else {
      used = next;
    }
  }

  return lines;
}

/** The lines `text` takes at a type size in a line `width` wide, a word wider than the line broken inside itself. */
export function linesAt(text: string, font: number, width: number): number {
  const room = width / font;
  const total = graphemes(text).reduce((w, g) => w + letterEms(g), 0);

  return (
    linesOf(text, room, { emsOf: letterEms, whole: false }) ??
    Math.ceil(total / room)
  );
}

type Room = {
  width: number;
  height: number;
  /** The phone's own text size. */
  fontScale: number;
  most: number;
  least: number;
};

/** The largest type size from `most` down to `least` at which every text fits, or null when none does. */
function largestFit(
  texts: readonly string[],
  { width, height, fontScale, most, least }: Room,
  settingAt: (font: number) => Setting,
): number | null {
  for (let font = most; font >= least; font -= 1) {
    const size = font * fontScale;
    const fits = texts.every((text) => {
      const lines = linesOf(text, width / size, settingAt(font));

      return lines !== null && lines * size * LINE <= height;
    });

    if (fits) {
      return font;
    }
  }

  return null;
}

/**
 * The type size a few texts share (Dance-off's four meanings, a word
 * lesson's four answers, or its one prompt): the largest, from `most` down to
 * `least`, at which each fits `width` and `height` with every word whole. It
 * is estimated: one size for several texts can't come from React Native's
 * layout of any one of them, and its own shrinking breaks a word that is
 * wider than the line. `emsOf` measures a letter: `letterEms` where a button
 * is narrow enough for one wide letter to matter. `whole` keeps a word whole
 * in a script with no spaces too.
 */
export const pickFont = (
  texts: readonly string[],
  room: Room,
  emsOf: (grapheme: string) => number = ems,
  whole = false,
): number => largestFit(texts, room, () => ({ emsOf, whole })) ?? room.least;

/**
 * `pickFont` for names in the bold pixel font's capitals (the ratings, a
 * scene's difficulties), a Japanese or Chinese name whole too. `spacingAt`
 * is their letter spacing at a type size. Null when a name doesn't fit even
 * at `least`, so the caller can arrange them another way.
 */
export const pickPixelFont = (
  names: readonly string[],
  room: Room,
  spacingAt: (font: number) => number,
): number | null =>
  largestFit(names, room, (font) => ({
    emsOf: (g) => pixelEms(g) + spacingAt(font) / font,
    whole: true,
  }));

/** The width of the longest word of `names` in the bold pixel font's capitals, estimated: a column at least this wide breaks none of them. A Korean name counts whole, as Android breaks one between any two syllables. */
export const longestWord = (
  names: readonly string[],
  font: number,
  spacing: number,
): number =>
  Math.ceil(
    Math.max(
      ...names
        .flatMap((name) =>
          /\p{Script=Hangul}/u.test(name) ? [name] : name.split(" "),
        )
        .map((word) => pixelWidth(word, font, spacing)),
    ),
  );
