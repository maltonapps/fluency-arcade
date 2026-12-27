/** Daily training's numbers (#1436). Kept apart from `game.ts`, which is full. */
export const TRAINING = {
  /** How long a training's sets add up to, at most. */
  ms: 10 * 60_000,
  /** The words of a set its card on the start screen names, before +N. */
  cardWords: 3,
} as const;
