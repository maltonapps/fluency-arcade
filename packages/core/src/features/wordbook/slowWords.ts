/**
 * WEAK SPOTS' RIGHT BUT SLOW (#1212, rules from #591): the words the
 * player knows but answers slowly, worked out from the last days of the
 * round log on read; nothing is stored.
 */
import { STUDY, WORDBOOK } from "../../config/game.ts";
import { askableWords } from "../../packs/index.ts";
import type { LanguagePack } from "../../packs/types.ts";
import { typicalMs } from "./answerTimes.ts";
import { type FocusRound, focusRounds } from "./focusRounds.ts";

/** A round with how long its answer took, which a word's typical time is read from. */
export type SlowRow = FocusRound & { answerMs: number | null };

/** A slow word and its typical time: the median of its timed right answers. */
export type SlowWord = { itemId: string; typicalMs: number };

/**
 * Every askable word (not a phrase: they take longer to type) with at
 * least `WORDBOOK.slowRights` timed right answers in the last days, at
 * least `WORDBOOK.slowRight` of its answers right, and a typical time over
 * `WORDBOOK.laneSlowOverMs`, which the word stats page calls SLOW. Slowest
 * first, then item id.
 */
export function slowWords(
  pack: LanguagePack,
  rows: readonly SlowRow[],
  now: Date,
): SlowWord[] {
  const words = new Set(askableWords(pack).map((w) => w.id));
  // Loops rather than Map.groupBy, which the mobile app's Hermes lacks.
  const byItem = new Map<string, SlowRow[]>();

  for (const row of focusRounds(rows, now)) {
    if (words.has(row.itemId)) {
      byItem.set(row.itemId, [...(byItem.get(row.itemId) ?? []), row]);
    }
  }

  return [...byItem]
    .flatMap(([itemId, answers]): SlowWord[] => {
      const right = answers.filter((a) => a.outcome === "correct");
      const timed = right.filter((a) => a.answerMs !== null).length;
      const ms = typicalMs(answers);

      return timed >= WORDBOOK.slowRights &&
        right.length >= WORDBOOK.slowRight * answers.length &&
        ms !== null &&
        ms > WORDBOOK.laneSlowOverMs
        ? [{ itemId, typicalMs: ms }]
        : [];
    })
    .sort(
      (a, b) =>
        b.typicalMs - a.typicalMs ||
        (a.itemId < b.itemId ? -1 : a.itemId > b.itemId ? 1 : 0),
    );
}

/** RIGHT BUT SLOW's deck: the slow words, slowest first, at most a linked deck's `STUDY.missedMax`. */
export const slowWordIds = (
  pack: LanguagePack,
  rows: readonly SlowRow[],
  now: Date,
): string[] =>
  slowWords(pack, rows, now)
    .slice(0, STUDY.missedMax)
    .map((s) => s.itemId);
