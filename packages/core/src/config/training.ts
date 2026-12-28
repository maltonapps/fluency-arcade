/** Daily training's numbers (#1436). Kept apart from `game.ts`, which is full. */
export const TRAINING = {
  /** About how long a training takes: its sets are cut to it, and new words fill it. */
  ms: 10 * 60_000,
  maxSets: 4,
  /** The words a set's card and RIGHT AT LAST name, before +N. */
  cardWords: 3,
} as const;
