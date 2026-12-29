/**
 * The DUE items the Wordbook's PRACTISE asks (#661), the way a practice duel
 * asks them, and the account's average answer time. The server lists the
 * DUE items; the apps work out the way from them (`practise.ts`).
 */
import { WORDBOOK } from "../../config/game.ts";
import type { AnswerRow, TimedAnswerRow } from "../../game/fsrs/dueCards.ts";
import { gapsByItem } from "../../game/minigames/gap-guard/gapGuardRounds.ts";
import { practiceWords } from "../../game/minigames/word-strike/wordStrikeRounds.ts";
import { askableGaps } from "../../packs/index.ts";
import type { LanguagePack } from "../../packs/types.ts";
import { FOCUS_KINDS, type FocusKind, focusKindOf } from "./focusKinds.ts";
import type { LabelledItem } from "./wordbookLabels.ts";

/** A DUE item: its recall chance and the way of its latest miss (null if never missed outside Typing race). */
export type DueItem = {
  itemId: string;
  recall: number;
  missKind: FocusKind | null;
};

/** Items to practise, in practice order, and the way their practice duel asks them. */
export type PracticePick = { kind: FocusKind; itemIds: string[] };

/** The ids among these that a practice duel in this way can ask. */
export type Askable = (
  kind: FocusKind,
  ids: readonly string[],
) => readonly string[];

/** The ids among `ids` a practice duel in this way can ask in `pack`: gap sentences for Gap Guard, words for the rest. */
export function askableIn(
  pack: LanguagePack,
  kind: FocusKind,
  ids: readonly string[],
): string[] {
  if (kind === "gap") {
    const byItem = gapsByItem(askableGaps(pack));

    return ids.filter((id) => byItem.has(id));
  }

  return practiceWords(pack, ids).map((w) => w.id);
}

/** Each item's kind of its latest miss (Typing race aside); items never missed are absent. */
function lastMissKinds(rows: Iterable<AnswerRow>): Map<string, FocusKind> {
  const latest = new Map<string, { at: Date; kind: FocusKind }>();

  for (const row of rows) {
    const kind = focusKindOf(row.promptKind);
    const seen = latest.get(row.itemId);

    if (row.outcome !== "correct" && kind && (!seen || row.at > seen.at)) {
      latest.set(row.itemId, { at: row.at, kind });
    }
  }

  return new Map([...latest].map(([itemId, { kind }]) => [itemId, kind]));
}

/**
 * Up to `max` of `ids` (in their order) a practice duel can ask, in the way
 * the most of them were last missed in (`missedIn`), then the way that asks
 * the most, then the earlier in `FOCUS_KINDS`.
 */
function pickWay(
  ids: readonly string[],
  missedIn: (itemId: string) => FocusKind | null | undefined,
  askable: Askable,
  max: number,
): PracticePick {
  const scored = FOCUS_KINDS.map((kind) => {
    const can = new Set(askable(kind, ids));
    const itemIds = ids.filter((id) => can.has(id)).slice(0, max);

    return {
      pick: { kind, itemIds },
      missed: itemIds.filter((id) => missedIn(id) === kind).length,
    };
  });

  return scored.reduce((best, s) =>
    s.missed > best.missed ||
    (s.missed === best.missed &&
      s.pick.itemIds.length > best.pick.itemIds.length)
      ? s
      : best,
  ).pick;
}

/** The DUE items among `items` (labelled from `rows`), lowest recall chance first, ties by item id. */
export function dueItems(
  items: readonly LabelledItem[],
  rows: Iterable<AnswerRow>,
): DueItem[] {
  const missKinds = lastMissKinds(rows);

  return (
    items
      .flatMap((i) =>
        i.label.label === "due"
          ? [
              {
                itemId: i.itemId,
                recall: i.label.recall,
                missKind: missKinds.get(i.itemId) ?? null,
              },
            ]
          : [],
      )
      // A fresh array from flatMap, so sorting it in place is safe (Hermes has no `toSorted`).
      .sort((a, b) => a.recall - b.recall || a.itemId.localeCompare(b.itemId))
  );
}

/** What PRACTISE asks of `due` (in its order): up to `WORDBOOK.duePracticeMax`, in the way most were last missed in. */
export const duePractice = (
  due: readonly DueItem[],
  askable: Askable,
): PracticePick => {
  const kinds = new Map(due.map((d) => [d.itemId, d.missKind]));

  return pickWay(
    due.map((d) => d.itemId),
    (id) => kinds.get(id),
    askable,
    WORDBOOK.duePracticeMax,
  );
};

/**
 * The account's average answer time: its right answers (Typing race aside)
 * in the `WORDBOOK.answerTimeDays` up to `now`, or `WORDBOOK.answerTimeMs`
 * with none.
 */
export function answerTimeMs(
  rows: Iterable<TimedAnswerRow>,
  now: Date,
): number {
  const from = now.getTime() - WORDBOOK.answerTimeDays * 86_400_000;
  let sum = 0;
  let count = 0;

  for (const r of rows) {
    if (
      r.outcome === "correct" &&
      r.promptKind !== "typing" &&
      r.answerMs !== null &&
      r.at.getTime() > from &&
      r.at <= now
    ) {
      sum += r.answerMs;
      count += 1;
    }
  }

  return count === 0 ? WORDBOOK.answerTimeMs : sum / count;
}

/** ABOUT N MIN: `items` rounds at `answerMs` each, rounded up to whole minutes, at least 1. */
export const practiceMinutes = (items: number, answerMs: number) =>
  Math.max(1, Math.ceil((items * answerMs) / 60_000));
