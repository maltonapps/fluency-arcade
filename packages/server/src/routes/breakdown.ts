import { currentUserId } from "../auth.ts";
import { readStatsLock } from "../features/premium/data/statsLock.ts";
import { readAppBreakdown } from "../features/progress-page/breakdownRead.ts";
import { breakdownGet } from "../features/progress-page/progressGet.ts";

/**
 * The signed-in account's BREAKDOWN rows in one pack, for the mobile app
 * (#1055): every game, difficulty, prompt kind, offered topic or offered
 * grammar point (`?by=game|difficulty|prompt|topic|grammar`) over the window (`?window=4w|3m|all`), read as the web's table reads them.
 */
export const GET = breakdownGet({
  currentUserId,
  readStatsLock,
  readAppBreakdown,
});
