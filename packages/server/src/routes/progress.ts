import { currentUserId } from "../auth.ts";
import { readStatsLock } from "../features/premium/data/statsLock.ts";
import { progressGet } from "../features/progress-page/progressGet.ts";
import { readAppProgress } from "../features/progress-page/progressRead.ts";

/**
 * The signed-in account's Progress page in one pack and window
 * (`?window=4w|3m|all`), for the mobile app (#606): SOLID ITEMS, RIGHT
 * ANSWERS and SPEED over the window, and PACK COVERAGE, read as the web's
 * page reads them.
 */
export const GET = progressGet({
  currentUserId,
  readStatsLock,
  readAppProgress,
});
