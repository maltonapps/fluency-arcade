import {
  answerTimeMs,
  dueItems,
} from "@fluency-arcade/core/features/wordbook/dueToday";
import { mixedUpPairs } from "@fluency-arcade/core/features/wordbook/mixedUp";
import { progressWeeks } from "@fluency-arcade/core/features/wordbook/progressWeeks";
import { slowWords } from "@fluency-arcade/core/features/wordbook/slowWords";
import { troubleByItem } from "@fluency-arcade/core/features/wordbook/troubleWords";
import { weakestTopic } from "@fluency-arcade/core/features/wordbook/weakestTopic";
import { weakWay } from "@fluency-arcade/core/features/wordbook/weakWay";
import type { WordbookBoards } from "@fluency-arcade/core/features/wordbook/wordbook";
import {
  labelByItem,
  type LabelledItem,
  solidByItem,
} from "@fluency-arcade/core/features/wordbook/wordbookLabels";
import { askableGaps, loadPack } from "@fluency-arcade/core/packs/index";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";

import { answerLog } from "./answerLog.ts";
import { readAnswerLog } from "./data/answerLogRead.ts";
import { readRecentRows, type RecentRow } from "./data/recentRows.ts";
import { loadItemIds } from "./data/wordbookItems.ts";

/**
 * PROGRESS and the findings as of `now` (#599, #661, #1033, #592, #1212),
 * from an account's round log in the pack, its labels then (`items`) and its
 * last days' rounds (`recent`). `recent` may still hold items the pack
 * doesn't know; the log and the labels hold only `known` ones.
 */
export function wordbookBoardsOf(
  pack: LanguagePack,
  known: ReadonlySet<string>,
  { items: byItem, rows }: ReturnType<typeof answerLog>,
  items: readonly LabelledItem[],
  recent: readonly RecentRow[],
  now: Date,
): WordbookBoards {
  const slow = slowWords(pack, recent, now);
  const slowest = slow.at(0);

  return {
    weeks: progressWeeks(rows, solidByItem(byItem), now),
    today:
      items.length === 0
        ? null
        : {
            due: dueItems(items, rows),
            answerMs: answerTimeMs(rows, now),
            trouble: troubleByItem(byItem),
            weakTopic: weakestTopic(pack, rows, items),
            weakWay: weakWay(
              recent.filter((r) => known.has(r.itemId)),
              now,
              { gaps: askableGaps(pack).length > 0 },
            ),
            mixedUp: mixedUpPairs(pack, recent, now).at(0) ?? null,
            slow: slowest ? { count: slow.length, slowest } : null,
          },
  };
}

/**
 * PROGRESS and the findings for an account in one pack, for the
 * `/wordbook` page, worked out from its round log on read with the
 * Wordbook's labels: nothing is stored. Rounds of items the pack doesn't
 * know are left out, as the list leaves them out. The caller has read the
 * session and checked the pack.
 */
export async function readWordbookBoards(
  userId: string,
  packId: string,
): Promise<WordbookBoards> {
  const now = new Date();
  const [pack, known, packed, recent] = await Promise.all([
    loadPack(packId),
    loadItemIds(packId),
    readAnswerLog(userId, packId),
    readRecentRows(userId, packId, now),
  ]);
  const log = answerLog(packed, known);

  return wordbookBoardsOf(
    pack,
    known,
    log,
    labelByItem(log.items, now),
    recent,
    now,
  );
}
