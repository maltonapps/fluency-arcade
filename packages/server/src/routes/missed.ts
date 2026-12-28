import { isPackId } from "@fluency-arcade/core/packs/index";

import { currentUserId } from "../auth.ts";
import { readMissedLists } from "../features/study/data/missed.ts";
import { missedGet } from "../features/study/missedGet.ts";

/**
 * The signed-in account's missed lists in one pack, for the mobile app's
 * solo duels' comebacks: the same read as the web's `loadMissedLists`
 * server action.
 */
export const GET = missedGet({ currentUserId, isPackId, readMissedLists });
