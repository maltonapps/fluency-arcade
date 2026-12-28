import type { FocusSet } from "@fluency-arcade/core/features/study/studySets";
import { WORDBOOK_TAG } from "@fluency-arcade/server/cacheTags";
import { readFocusDeck } from "@fluency-arcade/server/features/study/data/focusDeck";
import { cacheLife, cacheTag } from "next/cache";

import { signedInUserId } from "../../../../server/signedIn";

import "server-only";

/**
 * The signed-in account's WEAK SPOTS deck (`readFocusDeck`), for
 * `/study/session?deck=mixed` and `?deck=slow`; none for a guest. Kept like
 * the Wordbook (`WORDBOOK_TAG`), so a session recorded brings it up to date.
 */
export async function loadFocusDeck(
  packId: string,
  deck: FocusSet,
): Promise<string[]> {
  "use cache: private";
  cacheLife("minutes");
  cacheTag(WORDBOOK_TAG);

  const userId = await signedInUserId();

  return userId ? readFocusDeck(userId, packId, deck) : [];
}
