/** A full-width character (Chinese, Japanese, Korean) is as wide as its size; the pixel font's letters are 0.6 of theirs. */
const WIDE = 1 / 0.6;

/** Hangul Jamo, the first block of full-width characters; the scripts before it are as narrow as Latin. */
const FIRST_WIDE = 0x1100;

/**
 * How many of the pixel font's letters wide a game's name is at its longest
 * word, the part that can't wrap: what an ARCADE tile sizes the name by, so
 * only a name too long for its tile shrinks (#1328).
 */
export const nameLetters = (name: string): number =>
  Math.max(
    ...name
      .split(/\s+/)
      .map((word) =>
        Array.from(word).reduce(
          (n, char) =>
            n + ((char.codePointAt(0) ?? 0) >= FIRST_WIDE ? WIDE : 1),
          0,
        ),
      ),
  );

/** Jua's narrow letters: i, l, a capital I and the thin marks. */
const NARROW_LETTER = /[iíîïlłI'’(),.]/u;

/** Jua's wide letters: m, w, ß, œ and the capitals. */
const WIDE_LETTER = /[mwßœ\p{Lu}]/u;

/** A letter's width over a normal one's, which is 0.53 of Jua's size: a rough group, never narrower than a long word needs. */
function wordLetter(char: string): number {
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
