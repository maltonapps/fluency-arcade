import {
  secondsUntilNextDay,
  utcDay,
} from "@fluency-arcade/core/features/daily/daily";
import { trainingDone } from "@fluency-arcade/core/features/training/training";
import { TRAINING_TAG } from "@fluency-arcade/server/cacheTags";
import { readSets } from "@fluency-arcade/server/features/training/data/training";
import { cacheLife, cacheTag } from "next/cache";

import "server-only";

/** Whether the account has finished today's training in this pack, cached in this browser's router until the next UTC day. */
export async function loadTrainingDone(
  userId: string,
  packId: string,
): Promise<boolean> {
  "use cache: private";
  const now = new Date();
  const seconds = secondsUntilNextDay(now);

  cacheLife({ stale: seconds, revalidate: seconds, expire: seconds });
  cacheTag(TRAINING_TAG);

  return trainingDone((await readSets(userId, packId, utcDay(now))) ?? []);
}
