import { isPackId } from "@fluency-arcade/core/packs/index";

import { currentUserId } from "../auth.ts";
import { readDueCards } from "../features/study/data/due.ts";
import { dueGet } from "../features/study/dueGet.ts";

/**
 * The signed-in account's due cards in one pack, for the mobile app's solo
 * duels: the same read as the web's `loadDueCards` server action.
 */
export const GET = dueGet({ currentUserId, isPackId, readDueCards });
