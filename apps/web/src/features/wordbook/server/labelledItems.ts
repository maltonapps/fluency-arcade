import { labelItems } from "@fluency-arcade/core/features/wordbook/wordbookLabels";
import { readAnswerRows } from "@fluency-arcade/server/features/study/data/due";

import "server-only";

/**
 * An account's items in one pack with the labels the Wordbook gives them
 * (#590), worked out from its round log on read: every item answered
 * outside Typing race. For a read that needs the labels alone (the
 * gallery); `readWordbookGroups` adds the item stats and groups them. The
 * caller has read the session and checked the pack.
 */
export async function readLabelledItems(userId: string, packId: string) {
  return labelItems(await readAnswerRows(userId, packId), new Date());
}
