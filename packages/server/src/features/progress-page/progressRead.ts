import { packCoverage } from "@fluency-arcade/core/features/progress-page/packCoverage";
import type { Progress } from "@fluency-arcade/core/features/progress-page/progressJson";
import {
  progressSeries,
  type ProgressWindow,
} from "@fluency-arcade/core/features/progress-page/progressSeries";
import { labelTimeline } from "@fluency-arcade/core/features/wordbook/wordbookLabels";
import {
  isPackId,
  loadPack,
  packItems,
} from "@fluency-arcade/core/packs/index";

import { readAnswerRows } from "@/features/study/server/data/due";

/**
 * The Progress page for an account in one pack (#596), worked out on read
 * from its round log with the Wordbook's labels: nothing is stored. Rounds
 * of items the pack doesn't know are left out, as the Wordbook leaves them
 * out. The caller has read the session and checked the pack.
 */
async function readProgress(
  userId: string,
  packId: string,
  window: ProgressWindow,
): Promise<Progress> {
  const [pack, all] = await Promise.all([
    loadPack(packId),
    readAnswerRows(userId, packId),
  ]);
  const items = packItems(pack);
  const known = new Set(items.map((i) => i.id));
  const rows = all.filter((r) => known.has(r.itemId));
  const now = new Date();
  const labelsAt = labelTimeline(rows);

  return {
    series: progressSeries(rows, labelsAt, window, now),
    coverage: packCoverage(items, labelsAt(now)),
  };
}

/** `readProgress` for a pack id from a URL: null for a pack the server doesn't know. */
export const readAppProgress = (
  userId: string,
  packId: unknown,
  window: ProgressWindow,
) =>
  isPackId(packId)
    ? readProgress(userId, packId, window)
    : Promise.resolve(null);
