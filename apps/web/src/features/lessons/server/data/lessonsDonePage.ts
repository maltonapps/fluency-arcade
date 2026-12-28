import type { LessonsDone } from "@fluency-arcade/core/features/lessons/lessonsDone";
import { readLessonsDone } from "@fluency-arcade/server/features/lessons/data/lessonsDone";
import { cacheLife, cacheTag } from "next/cache";

import "server-only";

/** The tag on an account's cached done lessons; adding lessons updates it. */
export const LESSONS_TAG = "lessons";

/** `readLessonsDone`, cached in this browser's router until `LESSONS_TAG` is updated. */
export async function loadLessonsDone(
  userId: string,
  packId: string,
): Promise<LessonsDone> {
  "use cache: private";
  cacheLife("minutes");
  cacheTag(LESSONS_TAG);

  return readLessonsDone(userId, packId);
}
