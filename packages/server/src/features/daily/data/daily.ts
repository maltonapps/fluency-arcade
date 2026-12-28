import {
  type DailyStatus,
  dailyStatusOf,
} from "@fluency-arcade/core/features/daily/daily";
import { and, eq } from "drizzle-orm";

import { getDb } from "../../../../server/db";
import { dailyStreak } from "../../../../server/schema";

/** Where an account stands today in one pack's daily challenge, read fresh. */
export async function readDailyStatus(
  userId: string,
  packId: string,
): Promise<DailyStatus> {
  const row = (
    await getDb()
      .select({ lastDay: dailyStreak.lastDay, current: dailyStreak.current })
      .from(dailyStreak)
      .where(
        and(eq(dailyStreak.userId, userId), eq(dailyStreak.packId, packId)),
      )
  ).at(0);

  return dailyStatusOf(row ?? null, new Date());
}
