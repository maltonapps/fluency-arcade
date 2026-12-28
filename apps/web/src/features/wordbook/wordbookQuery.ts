import type { AppWordbook } from "@fluency-arcade/core/features/wordbook/wordbook";
import { appWordbookFromJson } from "@fluency-arcade/core/features/wordbook/wordbookJson";
import { wordbookAddress } from "@fluency-arcade/core/lib/apiAddresses";
import { queryOptions } from "@tanstack/react-query";

/** The first part of every Wordbook query key; a recorded duel invalidates them all. */
export const WORDBOOK_KEY = "wordbook";

async function fetchWordbook(
  packId: string,
  signal: AbortSignal,
): Promise<AppWordbook> {
  const res = await fetch(wordbookAddress(packId), {
    signal,
  });
  const book = appWordbookFromJson(res.ok ? await res.json() : null);

  if (!book) {
    throw new Error(`Wordbook answered ${String(res.status)}`);
  }

  return book;
}

/**
 * The signed-in account's whole Wordbook in one pack, from the Wordbook
 * route: the arcade games' word mix reads it (#1247).
 * One retry, so a failed read soon deals a guest's words.
 */
export const wordbookQuery = (packId: string) =>
  queryOptions({
    queryKey: [WORDBOOK_KEY, packId],
    queryFn: ({ signal }) => fetchWordbook(packId, signal),
    retry: 1,
  });
