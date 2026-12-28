import { and, eq } from "drizzle-orm";

import { getDb } from "../db.ts";
import { bestScore } from "../schema.ts";

/** An account's best scores in one pack, by minigame id, read fresh. */
export async function readBests(
  userId: string,
  packId: string,
): Promise<Record<string, number>> {
  const rows = await getDb()
    .select({ minigameId: bestScore.minigameId, score: bestScore.score })
    .from(bestScore)
    .where(and(eq(bestScore.userId, userId), eq(bestScore.packId, packId)));

  return Object.fromEntries(rows.map((r) => [r.minigameId, r.score]));
}
