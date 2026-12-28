import { WORDBOOK } from "@fluency-arcade/core/config/game";
import type { WordbookDetail } from "@fluency-arcade/core/features/wordbook/wordbook";
import { wordStatsFromJson } from "@fluency-arcade/core/features/wordbook/wordbookJson";
import { wordStatsAddress } from "@fluency-arcade/core/lib/apiAddresses";
import { queryOptions } from "@tanstack/react-query";

/** The first part of every word stats query key; a recorded duel invalidates them all. */
export const WORD_STATS_KEY = "word-stats";

/** A word stats answer other than 200, or stats that don't read. */
export class WordStatsError extends Error {
  readonly status: number;

  constructor(status: number) {
    super(`Word stats answered ${String(status)}`);
    this.status = status;
  }
}

/** One retry for a dropped connection or a server error; a guest (401) or unknown item (404) won't change. */
export const retryWordStats = (failures: number, error: Error) =>
  failures < 1 &&
  !(
    error instanceof WordStatsError &&
    (error.status === 401 || error.status === 404)
  );

async function fetchWordStats(
  packId: string,
  itemId: string,
  signal: AbortSignal,
): Promise<WordbookDetail> {
  const res = await fetch(wordStatsAddress(packId, itemId), { signal });
  const stats = wordStatsFromJson(res.ok ? await res.json() : null);

  if (!stats) {
    throw new WordStatsError(res.status);
  }

  return stats;
}

/**
 * One item's stats for the signed-in account, kept in the browser for a few
 * minutes: reopening a row, or coming back to the Wordbook, shows them with
 * no request. Hovering or focusing a row prefetches them.
 */
export const wordStatsQuery = (packId: string, itemId: string) =>
  queryOptions({
    queryKey: [WORD_STATS_KEY, packId, itemId],
    queryFn: ({ signal }) => fetchWordStats(packId, itemId, signal),
    staleTime: WORDBOOK.statsFreshMs,
    retry: retryWordStats,
  });
