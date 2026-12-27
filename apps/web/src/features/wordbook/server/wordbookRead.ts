import type { AppWordbook } from "@fluency-arcade/core/features/wordbook/wordbook";
import { isPackId } from "@fluency-arcade/core/packs/index";

import { readAnswerRows } from "@/features/study/server/data/due";

import { readMissedCount } from "./data/wordbookItems";
import { readWordbookBoards } from "./wordbookBoards";
import { readWordbookGroups } from "./wordbookGroups";

import "server-only";

/**
 * An account's Wordbook in one pack for the mobile app and the web's word
 * mix: every item grouped by label, whole (the app shows each group's first
 * rows and applies the search and filters itself, as the web does while
 * filtering), with PROGRESS and the findings, both from one read of its round
 * log, and the account menu's missed count. Null for a pack the server doesn't know. The caller has read the
 * session: the Wordbook route.
 */
export async function readAppWordbook(
  userId: string,
  packId: unknown,
): Promise<AppWordbook | null> {
  if (!isPackId(packId)) {
    return null;
  }

  const rows = readAnswerRows(userId, packId);
  const [book, boards, missed] = await Promise.all([
    readWordbookGroups(userId, packId, rows),
    readWordbookBoards(userId, packId, rows),
    readMissedCount(userId, packId),
  ]);

  return { book, boards, missed };
}
