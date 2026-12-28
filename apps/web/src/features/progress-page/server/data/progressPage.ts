import type { Breakdown } from "@fluency-arcade/core/features/progress-page/breakdown";
import type { ProgressWindow } from "@fluency-arcade/core/features/progress-page/progressSeries";
import { isPackId } from "@fluency-arcade/core/packs/index";
import { WORDBOOK_TAG } from "@fluency-arcade/server/cacheTags";
import { readBreakdown } from "@fluency-arcade/server/features/progress-page/breakdownRead";
import { readAppProgress } from "@fluency-arcade/server/features/progress-page/progressRead";
import { cacheLife, cacheTag } from "next/cache";

import { signedInUserId } from "@/server/signedIn";

import "server-only";

/**
 * The signed-in account's Progress page in one pack and window, kept like
 * the Wordbook's reads (`loadWordbookGroups`): private to this browser for a
 * few minutes, cleared by a duel recorded (`WORDBOOK_TAG`). Null for a
 * guest or a pack the server doesn't know.
 */
export async function loadProgress(packId: string, window: ProgressWindow) {
  "use cache: private";
  cacheLife("minutes");
  cacheTag(WORDBOOK_TAG);

  const userId = await signedInUserId();

  return userId ? readAppProgress(userId, packId, window) : null;
}

/** The breakdown table for one pack, window and switch, kept like `loadProgress`. */
export async function loadBreakdown(
  packId: string,
  window: ProgressWindow,
  by: Breakdown,
) {
  "use cache: private";
  cacheLife("minutes");
  cacheTag(WORDBOOK_TAG);

  const userId = await signedInUserId();

  return userId && isPackId(packId)
    ? readBreakdown(userId, packId, window, by)
    : null;
}
