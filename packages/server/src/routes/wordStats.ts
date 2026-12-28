import { readStatsLock } from "@/features/premium/server/data/statsLock";
import { loadWordbookItem } from "@/features/wordbook/server/data/wordbookDetail";
import { wordStatsGet } from "@/features/wordbook/server/wordStatsGet";
import { currentUserId } from "@/server/auth";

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
