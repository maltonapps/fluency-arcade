import { currentUserId } from "../auth.ts";
import { readStatsLock } from "../features/premium/data/statsLock.ts";
import { loadWordbookItem } from "../features/wordbook/data/wordbookDetail.ts";
import { wordStatsGet } from "../features/wordbook/wordStatsGet.ts";

/**
 * An opened Wordbook row's stats for the signed-in account, which the browser
 * fetches and keeps with TanStack Query: a route handler, so opening a row
 * doesn't render the page on the server again.
 */
export const GET = wordStatsGet({
  currentUserId,
  readStatsLock,
  loadWordbookItem,
});
