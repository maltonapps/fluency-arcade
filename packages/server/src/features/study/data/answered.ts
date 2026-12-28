import { and, eq } from "drizzle-orm";

import { getDb } from "../../../../server/db";
import { itemStat } from "../../../../server/schema";

/** Every item an account has answered in one pack, in any prompt kind (Typing race's too): what NEW WORDS leaves out. */
export async function readAnsweredIds(
  userId: string,
  packId: string,
): Promise<Set<string>> {
  const rows = await getDb()
    .selectDistinct({ itemId: itemStat.itemId })
    .from(itemStat)
    .where(and(eq(itemStat.userId, userId), eq(itemStat.packId, packId)));

  return new Set(rows.map((r) => r.itemId));
}
