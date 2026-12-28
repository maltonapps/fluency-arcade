import { sql } from "drizzle-orm";

import { totalsByItem, type TotalsRound } from "@/features/wordbook/itemTotals";

import { getDb } from "./db";
import { itemStat } from "./schema";

import "server-only";

/**
 * The item stats write for rounds played in order: their totals added onto
 * the stored ones (ADR 0008). A game sent late (#1476) can be older than what
 * is stored: it adds its counts, and moves only the first seen and last missed
 * times, never the latest answer or its run. A query for a batch, so it lands in the same
 * transaction as the round log it counts.
 */
export function addItemStats(
  userId: string,
  packId: string,
  rounds: readonly { r: TotalsRound; at: Date }[],
) {
  const newer = sql`excluded.last_seen_at >= ${itemStat.lastSeenAt}`;

  return getDb()
    .insert(itemStat)
    .values(totalsByItem(rounds).map((t) => ({ userId, packId, ...t })))
    .onConflictDoUpdate({
      target: [
        itemStat.userId,
        itemStat.packId,
        itemStat.itemId,
        itemStat.promptKind,
      ],
      set: {
        right: sql`${itemStat.right} + excluded.right`,
        wrong: sql`${itemStat.wrong} + excluded.wrong`,
        timeouts: sql`${itemStat.timeouts} + excluded.timeouts`,
        // A miss in these rounds resets the run; otherwise their right answers extend it.
        streak: sql`case when not ${newer} then ${itemStat.streak}
          when excluded.last_missed_at is null then ${itemStat.streak} + excluded.streak else excluded.streak end`,
        lastOutcome: sql`case when ${newer} then excluded.last_outcome else ${itemStat.lastOutcome} end`,
        firstSeenAt: sql`least(${itemStat.firstSeenAt}, excluded.first_seen_at)`,
        lastSeenAt: sql`greatest(${itemStat.lastSeenAt}, excluded.last_seen_at)`,
        // Null, never missed, loses to any time.
        lastMissedAt: sql`greatest(${itemStat.lastMissedAt}, excluded.last_missed_at)`,
      },
    });
}
