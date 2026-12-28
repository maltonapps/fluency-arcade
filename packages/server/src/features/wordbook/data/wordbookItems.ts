import { loadPack, packItems } from "@fluency-arcade/core/packs/index";
import { and, eq, sql } from "drizzle-orm";

import { getDb } from "../../../../server/db";
import { itemStat } from "../../../../server/schema";

/** Every item id in the pack, retired ones included (ids are never reused). `loadPack` loads the pack once. */
export async function loadItemIds(packId: string): Promise<Set<string>> {
  const pack = await loadPack(packId);

  return new Set(packItems(pack).map((i) => i.id));
}

/**
 * The account's item stats in one pack, for items the pack knows: one array
 * parameter, so counts and pages leave out the same unknown items.
 */
export const mine = (userId: string, packId: string, ids: Set<string>) =>
  and(
    eq(itemStat.userId, userId),
    eq(itemStat.packId, packId),
    sql`${itemStat.itemId} = any(${sql.param([...ids])}::text[])`,
  );

/** How many items an account has missed in one pack: an item is missed once any of its prompt kinds has a miss. */
export async function readMissedCount(
  userId: string,
  packId: string,
): Promise<number> {
  const ids = await loadItemIds(packId);
  const [{ n }] = await getDb()
    .select({ n: sql<number>`count(distinct ${itemStat.itemId})::int` })
    .from(itemStat)
    .where(
      and(
        mine(userId, packId, ids),
        sql`${itemStat.wrong} + ${itemStat.timeouts} > 0`,
      ),
    );

  return n;
}
