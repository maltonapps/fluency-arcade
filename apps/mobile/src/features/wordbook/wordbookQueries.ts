import {
  type BreakdownRow,
  type Offered,
  rowKeys,
  type ShownBreakdown,
} from "@fluency-arcade/core/features/progress-page/breakdown";
import { breakdownFromJson } from "@fluency-arcade/core/features/progress-page/breakdownJson";
import {
  type Progress,
  progressFromJson,
} from "@fluency-arcade/core/features/progress-page/progressJson";
import type { ProgressWindow } from "@fluency-arcade/core/features/progress-page/progressSeries";
import type {
  AppWordbook,
  WordbookDetail,
} from "@fluency-arcade/core/features/wordbook/wordbook";
import {
  appWordbookFromJson,
  wordStatsFromJson,
} from "@fluency-arcade/core/features/wordbook/wordbookJson";
import { queryOptions } from "@tanstack/react-query";

import { api, ApiError } from "@/features/account/api";
import { readSignal } from "@/features/account/readLimit";

/**
 * The signed-in account's Wordbook in one pack: every item grouped by label,
 * with PROGRESS and the findings. The app shows each group's first rows and
 * applies the search and filters itself, by the web's rules. Read again
 * when the app comes back to the front (`focusManager` in `_layout.tsx`), so
 * games played on the web show. An arcade game waits for it, so it has a
 * time limit (`readSignal`).
 */
export const wordbookQuery = (packId: string) =>
  queryOptions({
    queryKey: ["wordbook", packId],
    queryFn: async (context): Promise<AppWordbook> => {
      const response = await api(
        `/api/packs/${encodeURIComponent(packId)}/wordbook`,
        { signal: readSignal(context) },
      );
      const book = appWordbookFromJson(await response.json());

      if (!book) {
        throw new Error("Not a Wordbook");
      }

      return book;
    },
  });

/**
 * An opened row's stats and its word stats page's answers, from the web's own
 * word stats route. A guest (401) or an item the account never answered (404)
 * won't change, so only a dropped connection or a server error is tried again.
 */
export const wordStatsQuery = (packId: string, itemId: string) =>
  queryOptions({
    retry: (failures, error) =>
      failures < 3 && !(error instanceof ApiError && error.status < 500),
    queryKey: ["word-stats", packId, itemId],
    queryFn: async (): Promise<WordbookDetail> => {
      const response = await api(
        `/api/packs/${encodeURIComponent(packId)}/words/${encodeURIComponent(itemId)}/stats`,
      );
      const stats = wordStatsFromJson(await response.json());

      if (!stats) {
        throw new Error("Not word stats");
      }

      return stats;
    },
  });

/**
 * The Progress page's charts and coverage in one pack and window, from the
 * web's progress route. Read again when the app comes back to the front,
 * as the Wordbook is.
 */
export const progressQuery = (packId: string, window: ProgressWindow) =>
  queryOptions({
    queryKey: ["progress", packId, window],
    queryFn: async (): Promise<Progress> => {
      const response = await api(
        `/api/packs/${encodeURIComponent(packId)}/progress?window=${window}`,
      );
      const progress = progressFromJson(await response.json());

      if (!progress) {
        throw new Error("Not progress");
      }

      return progress;
    },
  });

/**
 * The signed-in account's BREAKDOWN rows in one pack (#1055): every game,
 * difficulty, prompt kind, offered topic's (#1034) or offered grammar
 * point's (#1054) figures over the
 * window, from the web's breakdown route. Read again when the app comes back to the front, as
 * the Wordbook is.
 */
export const breakdownQuery = (
  packId: string,
  window: ProgressWindow,
  by: ShownBreakdown,
  /** The pack's offered topics and grammar points, TOPIC's and GRAMMAR's rows. */
  offered: Offered,
) =>
  queryOptions({
    queryKey: ["breakdown", packId, window, by],
    queryFn: async (): Promise<BreakdownRow[]> => {
      const response = await api(
        `/api/packs/${encodeURIComponent(packId)}/progress/breakdown?window=${window}&by=${by}`,
      );
      const rows = breakdownFromJson(
        await response.json(),
        rowKeys(by, offered),
      );

      if (!rows) {
        throw new Error("Not a breakdown");
      }

      return rows;
    },
  });
