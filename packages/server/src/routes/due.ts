import { isPackId } from "@fluency-arcade/core/packs/index";

import { readDueCards } from "@/features/study/server/data/due";
import { dueGet } from "@/features/study/server/dueGet";
import { currentUserId } from "@/server/auth";

/**
 * The signed-in account's due cards in one pack, for the mobile app's solo
 * duels: the same read as the web's `loadDueCards` server action.
 */
export const GET = dueGet({ currentUserId, isPackId, readDueCards });
