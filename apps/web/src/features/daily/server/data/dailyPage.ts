import {
  type DailyStatus,
  secondsUntilNextDay,
} from "@fluency-arcade/core/features/daily/daily";
import { DAILY_TAG } from "@fluency-arcade/server/cacheTags";
import { readDailyStatus } from "@fluency-arcade/server/features/daily/data/daily";
import { cacheLife, cacheTag } from "next/cache";

import "server-only";

/**
 * `readDailyStatus`, cached in this browser's router until the next UTC day,
 * when a new challenge starts; a daily run recorded updates `DAILY_TAG`.
 */
export async function loadDailyStatus(
  userId: string,
  packId: string,
): Promise<DailyStatus> {
  "use cache: private";
  const seconds = secondsUntilNextDay(new Date());

  cacheLife({ stale: seconds, revalidate: seconds, expire: seconds });
  cacheTag(DAILY_TAG);

  return readDailyStatus(userId, packId);
}
