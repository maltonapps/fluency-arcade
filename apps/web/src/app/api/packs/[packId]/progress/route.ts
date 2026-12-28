import { readStatsLock } from "@/features/premium/server/data/statsLock";
import { progressGet } from "@/features/progress-page/server/progressGet";
import { readAppProgress } from "@/features/progress-page/server/progressRead";
import { currentUserId } from "@/server/auth";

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
