import { isPackId } from "@fluency-arcade/core/packs/index";

import { dailyGet } from "@/features/daily/server/dailyGet";
import { readDailyStatus } from "@/features/daily/server/data/daily";
import { currentUserId } from "@/server/auth";

/**
 * Where the signed-in account stands today in one pack's daily challenge,
 * for the mobile app: the same read as the web's `loadDaily` server action.
 * A daily run is recorded through `POST /api/duels`, the web's own write.
 */
export const GET = dailyGet({ currentUserId, isPackId, readDailyStatus });
