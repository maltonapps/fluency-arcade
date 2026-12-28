import {
  type DueCard,
  dueCards,
  type TimedAnswerRow,
} from "@fluency-arcade/core/game/fsrs/dueCards";
import { and, eq, ne } from "drizzle-orm";

import { getDb } from "../../../../server/db";
import { duel, roundResult } from "../../../../server/schema";

/**
 * An account's whole round log in one pack outside Typing race, which cards
 * (#598), the Wordbook's labels (#590) and the Progress page (#596) are
 * worked out from on read, each with how its duel was answered (#1246).
 */
export function readAnswerRows(
  userId: string,
  packId: string,
): Promise<TimedAnswerRow[]> {
  return getDb()
    .select({
      itemId: roundResult.itemId,
      promptKind: roundResult.promptKind,
      outcome: roundResult.outcome,
      answerMs: roundResult.answerMs,
      at: roundResult.at,
      rating: roundResult.rating,
      answerBy: duel.answerBy,
    })
    .from(roundResult)
    .innerJoin(duel, eq(roundResult.duelId, duel.id))
    .where(
      and(
        eq(roundResult.userId, userId),
        eq(roundResult.packId, packId),
        ne(roundResult.promptKind, "typing"),
      ),
    );
}

/**
 * An account's due cards in one pack, most at risk first (#598): worked out
 * on read from its whole round log there, so nothing is stored.
 */
export async function readDueCards(
  userId: string,
  packId: string,
): Promise<DueCard[]> {
  return dueCards(await readAnswerRows(userId, packId), new Date());
}
