/**
 * The rounds WEAK SPOTS' MIXED UP and RIGHT BUT SLOW read (#1212): the
 * last days of the round log, translations only.
 */
import { FLASHCARDS_ID, WORDBOOK } from "../../config/game.ts";
import type { WayRow } from "./weakWay.ts";

/** What both read of a round besides their own fields. */
export type FocusRound = Pick<
  WayRow,
  "itemId" | "promptKind" | "outcome" | "at" | "minigameId"
>;

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * The rounds of the last `WORDBOOK.weakWayDays` days, as TRIPS YOU UP's,
 * less those that never count: Typing race, flashcards (rated, not
 * answered) and gap sentences.
 */
export function focusRounds<R extends FocusRound>(
  rows: readonly R[],
  now: Date,
): R[] {
  const since = now.getTime() - WORDBOOK.weakWayDays * DAY_MS;

  return rows.filter(
    (r) =>
      r.at.getTime() > since &&
      r.minigameId !== FLASHCARDS_ID &&
      r.promptKind !== "typing" &&
      r.promptKind !== "gap",
  );
}
