import type { AppWordbook } from "@fluency-arcade/core/features/wordbook/wordbook";
import { labelByItem } from "@fluency-arcade/core/features/wordbook/wordbookLabels";
import { isPackId, loadPack } from "@fluency-arcade/core/packs/index";

import { answerLog } from "./answerLog.ts";
import { readAnswerLog } from "./data/answerLogRead.ts";
import { readRecentRows } from "./data/recentRows.ts";
import { loadItemIds, readMissedCount } from "./data/wordbookItems.ts";
import { loadEntries } from "./data/wordbookTotals.ts";
import { wordbookBoardsOf } from "./wordbookBoards.ts";
import { wordbookGroupsOf } from "./wordbookGroups.ts";

/**
 * An account's Wordbook in one pack for the mobile app and the web's word
 * mix: every item grouped by label, whole (the app shows each group's first
 * rows and applies the search and filters itself, as the web does while
 * filtering), with PROGRESS and the findings, both from one read of its round
 * log and one set of labels, and the account menu's missed count. Null for a pack the server doesn't know. The caller has read the
 * session: the Wordbook route.
 */
export async function readAppWordbook(
  userId: string,
  packId: unknown,
): Promise<AppWordbook | null> {
  if (!isPackId(packId)) {
    return null;
  }

  const now = new Date();
  const [pack, known] = await Promise.all([
    loadPack(packId),
    loadItemIds(packId),
  ]);
  const [packed, recent, entries, missed] = await Promise.all([
    readAnswerLog(userId, packId),
    readRecentRows(userId, packId, now),
    loadEntries(userId, packId, known),
    readMissedCount(userId, packId),
  ]);
  const log = answerLog(packed, known);
  const items = labelByItem(log.items, now);

  // The book last: it is the largest, and nothing else needs it.
  const boards = wordbookBoardsOf(pack, known, log, items, recent, now);

  return { book: wordbookGroupsOf(items, entries, now), boards, missed };
}
