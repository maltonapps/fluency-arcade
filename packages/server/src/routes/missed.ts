import { isPackId } from "@fluency-arcade/core/packs/index";

import { readMissedLists } from "@/features/study/server/data/missed";
import { missedGet } from "@/features/study/server/missedGet";
import { currentUserId } from "@/server/auth";

/**
 * The signed-in account's missed lists in one pack, for the mobile app's
 * solo duels' comebacks: the same read as the web's `loadMissedLists`
 * server action.
 */
export const GET = missedGet({ currentUserId, isPackId, readMissedLists });
