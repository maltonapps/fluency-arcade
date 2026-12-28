import { shownPackId } from "@fluency-arcade/core/features/language/packCookie";
import type { MissedLists } from "@fluency-arcade/core/features/study/missedLists";
import { MISSED_KINDS } from "@fluency-arcade/core/features/wordbook/wordbookFilter";
import { cacheLife, cacheTag } from "next/cache";

import { WORDBOOK_TAG } from "../../../../server/cacheTags";
import { getCurrentUser } from "../../../../server/data/user";
import { readChosenPack } from "../../../language/server/chosenPack";
import { readMissedLists } from "./missed";

import "server-only";

/**
 * `readMissedLists` for every prompt kind, private and updated with the
 * Wordbook when a duel is recorded.
 */
async function loadMissedLists(userId: string, packId: string) {
  "use cache: private";
  cacheLife("minutes");
  cacheTag(WORDBOOK_TAG);

  return readMissedLists(userId, packId, MISSED_KINDS);
}

/**
 * The signed-in player's missed items in the chosen pack, every prompt kind,
 * so a practice duel has them before START; null for a guest.
 */
export async function loadChosenMissedLists(): Promise<MissedLists | null> {
  const [chosen, user] = await Promise.all([
    readChosenPack(),
    getCurrentUser(),
  ]);

  return user ? loadMissedLists(user.id, shownPackId(chosen)) : null;
}
