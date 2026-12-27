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
