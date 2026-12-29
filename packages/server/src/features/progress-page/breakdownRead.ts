import {
  type Breakdown,
  type BreakdownRow,
  breakdownRows,
  breakdownSkills,
  breakdownTopics,
} from "@fluency-arcade/core/features/progress-page/breakdown";
import type { ProgressWindow } from "@fluency-arcade/core/features/progress-page/progressSeries";
import { offeredGrammar } from "@fluency-arcade/core/game/minigames/shared/grammarGaps";
import {
  isPackId,
  loadPack,
  packItems,
} from "@fluency-arcade/core/packs/index";

import { gameAnswers } from "../wordbook/answerLog.ts";
import { readGameLog } from "../wordbook/data/answerLogRead.ts";

/**
 * The Progress page's breakdown table for an account in one pack (#605),
 * worked out on read from its round log as the charts are (`readProgress`):
 * rounds of items the pack doesn't know are left out, and an item's
 * difficulty is its tier, its topics are the offered topics' words and
 * the grammar rows are the offered grammar points, SKILL's words and
 * grammar points by word type and grammar group. The caller has read the session and checked the pack.
 */
export async function readBreakdown(
  userId: string,
  packId: string,
  window: ProgressWindow,
  by: Breakdown,
): Promise<BreakdownRow[]> {
  const [pack, log] = await Promise.all([
    loadPack(packId),
    readGameLog(userId, packId),
  ]);
  const tiers = new Map(packItems(pack).map((i) => [i.id, i.tier]));

  return breakdownRows(
    by,
    gameAnswers(log.filter((item) => tiers.has(item.itemId))),
    {
      tierOf: (id) => tiers.get(id),
      topics: breakdownTopics(pack),
      grammar: offeredGrammar(pack).map((g) => g.id),
      skills: breakdownSkills(pack),
    },
    window,
    new Date(),
  );
}

/** `readBreakdown` for a pack id from a URL, for the mobile app (#1055): null for a pack the server doesn't know. */
export const readAppBreakdown = (
  userId: string,
  packId: unknown,
  window: ProgressWindow,
  by: Breakdown,
) =>
  isPackId(packId)
    ? readBreakdown(userId, packId, window, by)
    : Promise.resolve(null);
