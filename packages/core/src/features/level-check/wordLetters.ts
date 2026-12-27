/** Hangul Jamo, the first block of full-width characters; the scripts before it are as narrow as Latin. */
const FIRST_WIDE = 0x1100;

/** A Hangul syllable, which Jua draws narrower than kana and Chinese characters. */
const HANGUL = /\p{Script=Hangul}/u;

/** Jua's narrow letters: i, l, a capital I and the thin marks. */
const NARROW_LETTER = /[iíîïlłI'’(),.]/u;

/** Jua's wide letters: m, w, ß, œ and the capitals. */
const WIDE_LETTER = /[mwßœ\p{Lu}]/u;

/** A letter's width over a normal one's, which is 0.53 of Jua's size: a rough group, never narrower than a long word needs. */
function wordLetter(char: string): number {
  if (HANGUL.test(char)) {
    return 1.6;
  }

  if ((char.codePointAt(0) ?? 0) >= FIRST_WIDE) {
    return 1.9;
  }

  if (NARROW_LETTER.test(char)) {
    return 0.57;
  }

  return WIDE_LETTER.test(char) ? 1.21 : 1;
}

/**
 * How many of the words font's normal letters wide an entry is at its widest
 * word: what a level check tile sizes it by (#1447). Jua's letters differ in
 * width where the pixel font's don't, so a plain count would shrink words
 * that fit.
 */
export const wordLetters = (text: string): number =>
  Math.max(
    ...text
      .normalize("NFC")
      .split(/\s+/)
      .map((word) =>
        Array.from(word).reduce((n, char) => n + wordLetter(char), 0),
      ),
  );
