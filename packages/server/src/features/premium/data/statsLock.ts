import { and, eq, ne } from "drizzle-orm";

import { getDb } from "../../../db.ts";
import { roundResult } from "../../../schema.ts";
import { statsLockReader } from "../lockedStats.ts";
import { readPremium } from "./premium.ts";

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
