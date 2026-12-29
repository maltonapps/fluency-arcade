/**
 * PROGRESS's weeks (#599): rolling weeks of `WORDBOOK.weekDays` days ending
 * now, as many as the account has played in (at most
 * `WORDBOOK.chartWeeks`). Worked out on read from the round log's labels at
 * each week's end; nothing is stored.
 */
import { WORDBOOK } from "../../config/game.ts";
import type { AnswerRow } from "../../game/fsrs/dueCards.ts";
import type { SolidAt } from "./wordbookLabels.ts";

/** One week: the items SOLID at its end, and its share of right answers (0 to 1; null with no answers). */
export type ProgressWeek = { solid: number; right: number | null };

const WEEK_MS = WORDBOOK.weekDays * 86_400_000;

/**
 * The weeks since the first round in `rows`, oldest first, this week (ending
 * at `now`) last: one only in the account's first week, none before any
 * round. `solidAt` counts the SOLID items of the same rounds.
 * Typing race answers never count.
 */
export function progressWeeks(
  rows: Iterable<AnswerRow>,
  solidAt: SolidAt,
  now: Date,
): ProgressWeek[] {
  /** The answers of each of the last weeks, this one first. */
  const recent = Array.from({ length: WORDBOOK.chartWeeks }, () => ({
    right: 0,
    total: 0,
  }));
  let first = Infinity;

  for (const row of rows) {
    if (row.promptKind !== "typing") {
      const at = row.at.getTime();
      const ago = Math.floor((now.getTime() - at) / WEEK_MS);
      const week = ago < 0 ? undefined : recent.at(ago);

      first = Math.min(first, at);

      if (week) {
        week.total += 1;
        week.right += row.outcome === "correct" ? 1 : 0;
      }
    }
  }

  if (first === Infinity) {
    return [];
  }

  const weeks = Math.max(0, Math.floor((now.getTime() - first) / WEEK_MS) + 1);
  const played = recent.slice(0, weeks);
  const solid = solidAt(
    played.map((_, ago) => new Date(now.getTime() - ago * WEEK_MS)),
  );

  return played
    .map(({ right, total }, ago) => ({
      solid: solid[ago],
      right: total > 0 ? right / total : null,
    }))
    .reverse();
}
