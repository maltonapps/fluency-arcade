import { readStatsLock } from "@/features/premium/server/data/statsLock";
import { wordbookGet } from "@/features/wordbook/server/wordbookGet";
import { readAppWordbook } from "@/features/wordbook/server/wordbookRead";
import { currentUserId } from "@/server/auth";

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
