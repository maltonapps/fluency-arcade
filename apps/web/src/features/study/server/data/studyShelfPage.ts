import type { StudyShelf } from "@fluency-arcade/core/features/study/studyShelf";
import { WORDBOOK_TAG } from "@fluency-arcade/server/cacheTags";
import { readStudyShelf } from "@fluency-arcade/server/features/study/data/studyShelf";
import { cacheLife, cacheTag } from "next/cache";

import { signedInUserId } from "../../../../server/signedIn";

import "server-only";

/**
 * The signed-in account's study screen in one pack (`readStudyShelf`), for
 * `/study/session`. Null for a guest or a pack the server doesn't know. Kept like
 * the Wordbook (`WORDBOOK_TAG`), so a session recorded brings the counts up
 * to date.
 */
export async function loadStudyShelf(
  packId: string,
): Promise<StudyShelf | null> {
  "use cache: private";
  cacheLife("minutes");
  cacheTag(WORDBOOK_TAG);

  const userId = await signedInUserId();

  return userId ? readStudyShelf(userId, packId) : null;
}
