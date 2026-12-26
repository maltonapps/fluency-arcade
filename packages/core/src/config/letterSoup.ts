/**
 * Letter soup's rules as numbers (#1290): its pots, times and points. Kept
 * apart from `game.ts`, which is full; its id and its setting key stay there
 * with the other games'.
 */

/**
 * Letter soup runs (#1290): bowls of letters with words hidden in them, each
 * found from its clue before the bowl's time runs out. Calm by design: one
 * time bar a bowl, and a wrong pick costs nothing.
 */
export const LETTER_SOUP = {
  hearts: 3,
  /**
   * Each difficulty's pot: its side in cells, the words hidden in it, whether
   * a clue shows the word beside its meaning, whether words also run
   * diagonally down to the right, and bowl 1's time with the floor it
   * shortens to.
   */
  pots: {
    easy: {
      side: 5,
      words: 4,
      showsWord: true,
      diagonal: false,
      timeMs: 50_000,
      floorMs: 15_000,
    },
    normal: {
      side: 6,
      words: 5,
      showsWord: false,
      diagonal: false,
      timeMs: 60_000,
      floorMs: 20_000,
    },
    hard: {
      side: 7,
      words: 6,
      showsWord: false,
      diagonal: true,
      timeMs: 75_000,
      floorMs: 25_000,
    },
  },
  /** What each bowl cleared takes off the next bowl's time. */
  timeStepMs: 5_000,
  /** A found word scores this times its tier; a cleared bowl its own points. */
  wordPoints: 10,
  bowlPoints: 50,
  /** The shortest word hidden, in letters: 2, or 3 in a pack whose hideable words use fewer than `alphabetBelow` different letters. */
  minLetters: 2,
  alphabetMinLetters: 3,
  alphabetBelow: 50,
  /** How long a pick that isn't a hidden word shakes its letters. */
  wrongMs: 400,
  /** How long the BOWL band shows before the next bowl is dealt, and how long TIME UP shows the words left: long enough to read each one and find it in the pot (#1326). */
  bowlBandMs: 1_800,
  timeUpMs: 4_000,
  /** The flames of the time bar, which go out one by one. */
  flames: 15,
} as const;
