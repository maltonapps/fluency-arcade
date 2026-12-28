import { SHOWN_BREAKDOWNS } from "@fluency-arcade/core/features/progress-page/breakdown";
import {
  offeredIds,
  offeredRows,
} from "@fluency-arcade/core/features/progress-page/offeredRows";
import { readWindow } from "@fluency-arcade/core/features/progress-page/progressParams";
import { WINDOWS } from "@fluency-arcade/core/features/progress-page/progressSeries";
import { loadPack } from "@fluency-arcade/core/packs/index";
import type { NetworkMode, QueryClient } from "@tanstack/react-query";

import { api } from "@/features/account/api";
import { bestQuery } from "@/features/duel/bestScore";
import { dueQuery, missedQuery } from "@/features/duel/duelReads";
import { missedKindsAsked } from "@/features/duel/missedKinds";
import { lessonsQuery } from "@/features/lessons/lessonsQuery";
import { storyQuery } from "@/features/story/storyQueries";
import {
  breakdownQuery,
  progressQuery,
  wordbookQuery,
} from "@/features/wordbook/wordbookQueries";
import { APP_ARCADE_GAMES } from "@/game/minigames/mobileMinigames";

/** How the reads are made: how old an answer may be to do without a new one, and what they do with no connection. */
interface ReadHow {
  staleTime: number;
  retry?: number;
  networkMode?: NetworkMode;
}

/**
 * Reads the account's progress in one pack, for OFFLINE PLAY to save: the
 * arcade's bests, what its games deal from, the Wordbook, story mode, the done
 * word lessons, and the Progress page in every window with BREAKDOWN as it
 * opens. An opened word's stats and BREAKDOWN's other views are saved only
 * once a screen reads them. Rejects when one can't be read.
 */
export async function readProgress(
  client: QueryClient,
  packId: string,
  how: ReadHow,
): Promise<void> {
  const offered = offeredIds(offeredRows(await loadPack(packId)));
  const [firstBreakdown] = SHOWN_BREAKDOWNS;

  await Promise.all([
    ...APP_ARCADE_GAMES.map((game) =>
      client.query({ ...bestQuery(packId, game), ...how }),
    ),
    client.query({ ...dueQuery(packId, []), ...how }),
    ...missedKindsAsked().map((kinds) =>
      client.query({ ...missedQuery(packId, kinds), ...how }),
    ),
    client.query({ ...wordbookQuery(packId), ...how }),
    client.query({ ...storyQuery(packId), ...how }),
    client.query({ ...lessonsQuery(packId, api), ...how }),
    ...WINDOWS.map((window) =>
      client.query({ ...progressQuery(packId, window), ...how }),
    ),
    client.query({
      ...breakdownQuery(packId, readWindow({}), firstBreakdown, offered),
      ...how,
    }),
  ]);
}
