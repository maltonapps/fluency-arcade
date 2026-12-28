import type { FocusSet } from "@fluency-arcade/core/features/study/studySets";
import { cacheLife, cacheTag } from "next/cache";

import { WORDBOOK_TAG } from "../../../../server/cacheTags";
import { signedInUserId } from "../../../../server/signedIn";
import { readFocusDeck } from "./focusDeck";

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
