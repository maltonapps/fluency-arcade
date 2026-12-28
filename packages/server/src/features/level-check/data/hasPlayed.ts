import { eq } from "drizzle-orm";

import { getDb } from "../../../../server/db";
import { duel } from "../../../../server/schema";

/**
 * Whether the account has any game in its word history, in any pack, read
 * fresh: the mobile app asks it through `GET /api/duels` (#792).
 */
export async function readHasPlayed(userId: string): Promise<boolean> {
  const rows = await getDb()
    .select({ id: duel.id })
    .from(duel)
    .where(eq(duel.userId, userId))
    .limit(1);

  return rows.length > 0;
}
