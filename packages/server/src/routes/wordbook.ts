import { currentUserId } from "../auth.ts";
import { readStatsLock } from "../features/premium/data/statsLock.ts";
import { wordbookGet } from "../features/wordbook/wordbookGet.ts";
import { readAppWordbook } from "../features/wordbook/wordbookRead.ts";

/**
 * The signed-in account's Wordbook in one pack, for the mobile app and the
 * arcade games' word mix (#1247): every item grouped by
 * label, with PROGRESS's figures and what to work on (#600). An opened row's stats come
 * from `words/[itemId]/stats`, the web's own route.
 */
export const GET = wordbookGet({
  currentUserId,
  readStatsLock,
  readAppWordbook,
});
