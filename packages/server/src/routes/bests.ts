import { isPackId } from "@fluency-arcade/core/packs/index";

import { currentUserId } from "../auth.ts";
import { readBests } from "../data/bests.ts";
import { bestGet, bestPut } from "../features/account/bestRoute.ts";
import { writeBest } from "../features/account/bestWrite.ts";

/** The signed-in account's best score in one minigame of a pack, for the mobile app. */
export const GET = bestGet({ currentUserId, isPackId, readBests });

/**
 * Save a best score to the signed-in account, for the mobile app: the same
 * write as the web's `saveAccountBest` server action. The web's copy of the
 * bests is private to each browser's router, so nothing is expired here: the
 * web shows the new best on its next load.
 */
export const PUT = bestPut({ currentUserId, writeBest });
