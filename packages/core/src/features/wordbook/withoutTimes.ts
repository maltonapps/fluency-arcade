import { type Label, LABELS } from "./itemLabel.ts";

/**
 * A Wordbook's rows without each word's average answer time and too-slow
 * count, which no Wordbook shows. Its too-slow answers are counted as wrong
 * ones, or the misses less the wrong answers would still tell them.
 */
export function withoutTimes<
  E extends {
    averageMs: number | null;
    timeouts: number;
    kinds: { wrong: number; timeouts: number }[];
  },
  B extends { groups: Record<Label, E[]> },
>(book: B): B {
  const groups = { ...book.groups };

  for (const label of LABELS) {
    groups[label] = groups[label].map((e) => ({
      ...e,
      averageMs: null,
      timeouts: 0,
      kinds: e.kinds.map((k) => ({
        ...k,
        wrong: k.wrong + k.timeouts,
        timeouts: 0,
      })),
    }));
  }

  return { ...book, groups };
}
