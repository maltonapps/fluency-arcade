import { readBests } from "@fluency-arcade/server/data/bests";
import { cacheLife, cacheTag } from "next/cache";

import "server-only";

/** The tag on an account's cached best scores; a best saved updates it. */
export const BESTS_TAG = "bests";

/**
 * `readBests`, private: kept only by this browser's router, until a best
 * saved updates `BESTS_TAG`.
 */
export async function loadBests(
  userId: string,
  packId: string,
): Promise<Record<string, number>> {
  "use cache: private";
  cacheLife("minutes");
  cacheTag(BESTS_TAG);

  return readBests(userId, packId);
}
