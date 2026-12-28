import type { lessonRecordOf } from "@fluency-arcade/core/features/lessons/lessonRecord";
import type { QueryClient } from "@tanstack/react-query";

import { saveGame } from "@/features/duel/accountSaves";

/**
 * Sends a finished drill to the account's word history the way every game
 * is sent (`lessonRecordOf`); it has no best score and no coach. Once kept,
 * the Wordbook is read again (`saveGame`): an empty one, which sent the
 * player here, may still be under the lesson. Never rejects: offline, the drill isn't kept.
 */
export async function saveLesson(
  queryClient: QueryClient,
  record: NonNullable<ReturnType<typeof lessonRecordOf>>,
  startedAt: number,
): Promise<void> {
  const { packId, minigameId, score } = record;

  await saveGame(
    queryClient,
    { packId, minigameId },
    { startedAt, score, readFirst: [], offerBest: false, record },
  );
}
