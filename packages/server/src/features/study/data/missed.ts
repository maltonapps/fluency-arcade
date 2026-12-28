import {
  type MissedLists,
  missedListsOf,
} from "@fluency-arcade/core/features/study/missedLists";
import type { PromptKind } from "@fluency-arcade/core/game/types";
import { and, eq, inArray, ne } from "drizzle-orm";

import { getDb } from "../../../../server/db";
import { itemStat } from "../../../../server/schema";

/**
 * An account's missed items in one pack for each prompt kind asked for: ids
 * whose last outcome in that kind wasn't right, for comebacks and practice.
 * One read for every kind.
 */
export async function readMissedLists(
  userId: string,
  packId: string,
  kinds: readonly PromptKind[],
): Promise<MissedLists> {
  const rows = await getDb()
    .select({ itemId: itemStat.itemId, promptKind: itemStat.promptKind })
    .from(itemStat)
    .where(
      and(
        eq(itemStat.userId, userId),
        eq(itemStat.packId, packId),
        inArray(itemStat.promptKind, [...kinds]),
        ne(itemStat.lastOutcome, "correct"),
      ),
    );

  return missedListsOf(kinds, rows);
}
