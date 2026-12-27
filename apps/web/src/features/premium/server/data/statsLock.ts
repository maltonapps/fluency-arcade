import { and, eq, ne } from "drizzle-orm";
import { connection } from "next/server";

import { getCurrentUser } from "@/server/data/user";
import { getDb } from "@/server/db";
import { roundResult } from "@/server/schema";

import { statsLockReader } from "../lockedStats";
import { premiumOnSale, readPremium } from "./premium";

import "server-only";

/** Whether an account's premium stats are locked in a pack (`statsLockReader`), for the routes, which have read the session. */
export const readStatsLock = statsLockReader({
  readPremium,
  hasAnswered: async (userId, packId) => {
    const rounds = await getDb()
      .select({ id: roundResult.id })
      .from(roundResult)
      .where(
        and(
          eq(roundResult.userId, userId),
          eq(roundResult.packId, packId),
          ne(roundResult.promptKind, "typing"),
        ),
      )
      .limit(1);

    return rounds.length > 0;
  },
});

/**
 * `readStatsLock` for the signed-in account, for a page. Premium is read by
 * the clock and never cached (ADR 0040), so while it is on sale an account's
 * page waits for a real visit: a prefetch stops at the skeleton.
 */
export async function loadStatsLock(packId: string) {
  if (!premiumOnSale()) {
    return false;
  }

  const user = await getCurrentUser();

  if (!user) {
    return false;
  }

  await connection();

  return readStatsLock(user.id, packId);
}
