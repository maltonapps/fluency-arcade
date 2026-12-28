import { hasMadeUp } from "@fluency-arcade/core/packs/index";
import { cacheLife, cacheTag } from "next/cache";
import { cookies } from "next/headers";

import { LEVEL_CHECK_COOKIE } from "@/features/level-check/levelCheckCookie";

import { WORDBOOK_TAG } from "../../../../server/cacheTags";
import { getCurrentUser } from "../../../../server/data/user";
import { readHasPlayed } from "./hasPlayed";

import "server-only";

/**
 * `readHasPlayed`, private to this browser's router, and updated with the
 * Wordbook when a duel is recorded.
 */
async function hasPlayed(userId: string): Promise<boolean> {
  "use cache: private";
  cacheLife("minutes");
  cacheTag(WORDBOOK_TAG);

  return readHasPlayed(userId);
}

/**
 * Whether `/` shows the level check in place of the hub (#769): a signed-in
 * account with no game yet, on a pack with made-up words, in a browser
 * without the `wd-level-check` cookie. Guests never see it (ADR 0032).
 */
export async function levelCheckDue(packId: string): Promise<boolean> {
  const [user, jar] = await Promise.all([getCurrentUser(), cookies()]);

  if (!user || !hasMadeUp(packId) || jar.has(LEVEL_CHECK_COOKIE)) {
    return false;
  }

  return !(await hasPlayed(user.id));
}
