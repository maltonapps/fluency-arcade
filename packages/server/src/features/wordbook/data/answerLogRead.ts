import { and, eq, ne, sql } from "drizzle-orm";

import { getDb } from "../../../db.ts";
import { duel, roundResult } from "../../../schema.ts";
import type { PackedItem } from "../answerLog.ts";

/** Grouped by bytes: sorting by the database's own language takes four times as long. */
const itemId = sql<string>`${roundResult.itemId} collate "C"`;

/** An item's answers as `PackedItem` has them (`concat_ws` leaves out a null at the end), in the order they were saved, so two at the same moment never swap. `at` is always whole milliseconds, as a duel's write works it out. */
const answers = sql<string>`string_agg(concat_ws(' ',
  ${roundResult.promptKind}, ${roundResult.outcome},
  coalesce(${roundResult.rating}, '-'), coalesce(${duel.answerBy}, '-'),
  round(date_part('epoch', ${roundResult.at}) * 1000)::bigint, ${roundResult.answerMs}
), ',' order by ${roundResult.id})`;

const mine = (userId: string, packId: string) =>
  and(
    eq(roundResult.userId, userId),
    eq(roundResult.packId, packId),
    ne(roundResult.promptKind, "typing"),
  );

/**
 * An account's whole round log in one pack outside Typing race: what
 * `readAnswerRows` reads, packed, for `answerLog` to go through.
 */
export async function readAnswerLog(
  userId: string,
  packId: string,
): Promise<PackedItem[]> {
  return getDb()
    .select({ itemId, answers })
    .from(roundResult)
    .innerJoin(duel, eq(duel.id, roundResult.duelId))
    .where(mine(userId, packId))
    .groupBy(itemId);
}

/** `readAnswerLog` with an item once for each minigame it was asked in, for the breakdown (`gameAnswers`). */
export async function readGameLog(
  userId: string,
  packId: string,
): Promise<(PackedItem & { game: string })[]> {
  return getDb()
    .select({ itemId, game: duel.minigameId, answers })
    .from(roundResult)
    .innerJoin(duel, eq(duel.id, roundResult.duelId))
    .where(mine(userId, packId))
    .groupBy(itemId, duel.minigameId);
}
