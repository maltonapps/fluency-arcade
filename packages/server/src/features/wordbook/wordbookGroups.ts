import { dueForecast } from "@fluency-arcade/core/features/wordbook/dueForecast";
import { byLabel } from "@fluency-arcade/core/features/wordbook/itemLabel";
import type {
  WordbookEntry,
  WordbookGroups,
} from "@fluency-arcade/core/features/wordbook/wordbook";
import {
  groupByLabel,
  labelByItem,
  type LabelledItem,
} from "@fluency-arcade/core/features/wordbook/wordbookLabels";

import { answerLog } from "./answerLog.ts";
import { readAnswerLog } from "./data/answerLogRead.ts";
import { loadItemIds } from "./data/wordbookItems.ts";
import { loadEntries } from "./data/wordbookTotals.ts";

/** The Wordbook's groups as of `at`, from its items' labels then and their item stats: an item without any is left out. */
export function wordbookGroupsOf(
  labelled: readonly LabelledItem[],
  entries: readonly WordbookEntry[],
  at: Date,
): WordbookGroups {
  const stats = new Map(entries.map((e) => [e.itemId, e]));
  const items = labelled.flatMap((item) => {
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

/**
 * An account's Wordbook in one pack (#590): every item it has answered
 * outside Typing race, labelled from its round log on read and grouped, with
 * its item stats and how many come due tomorrow (#603), every group whole.
 * Items the pack doesn't know are left out. The caller has read the
 * session and checked the pack.
 */
export async function readWordbookGroups(
  userId: string,
  packId: string,
): Promise<WordbookGroups> {
  const ids = await loadItemIds(packId);
  const [entries, log] = await Promise.all([
    loadEntries(userId, packId, ids),
    readAnswerLog(userId, packId),
  ]);
  const at = new Date();

  return wordbookGroupsOf(
    labelByItem(answerLog(log, ids).items, at),
    entries,
    at,
  );
}
