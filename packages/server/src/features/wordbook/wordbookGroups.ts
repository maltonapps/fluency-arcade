import { dueForecast } from "@fluency-arcade/core/features/wordbook/dueForecast";
import { byLabel } from "@fluency-arcade/core/features/wordbook/itemLabel";
import type { WordbookGroups } from "@fluency-arcade/core/features/wordbook/wordbook";
import {
  groupByLabel,
  labelItems,
} from "@fluency-arcade/core/features/wordbook/wordbookLabels";
import type { AnswerRow } from "@fluency-arcade/core/game/fsrs/dueCards";

import { readAnswerRows } from "@/features/study/server/data/due";

import { loadItemIds } from "./data/wordbookItems";
import { loadEntries } from "./data/wordbookTotals";

/**
 * An account's Wordbook in one pack (#590): every item it has answered
 * outside Typing race, labelled from its round log on read and grouped, with
 * its item stats and how many come due tomorrow (#603), every group whole.
 * Items the pack doesn't know are left out. The caller has read the
 * session and checked the pack; `answers` is its round log in the pack when the
 * caller has already started that read.
 */
export async function readWordbookGroups(
  userId: string,
  packId: string,
  answers: Promise<AnswerRow[]> = readAnswerRows(userId, packId),
): Promise<WordbookGroups> {
  const ids = await loadItemIds(packId);
  const [entries, rows] = await Promise.all([
    loadEntries(userId, packId, ids),
    answers,
  ]);
  const at = new Date();
  const stats = new Map(entries.map((e) => [e.itemId, e]));
  const items = labelItems(rows, at).flatMap((item) => {
    const entry = stats.get(item.itemId);

    return entry ? [{ ...entry, ...item }] : [];
  });
  const grouped = groupByLabel(items);

  return {
    counts: byLabel((label) => grouped[label].length),
    tomorrow: dueForecast(items, at).tomorrow,
    groups: grouped,
    whole: true,
    at,
  };
}
