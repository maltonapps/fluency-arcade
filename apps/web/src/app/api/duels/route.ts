import { duelsGet } from "@/features/duel/server/duelsGet";
import { duelsPost } from "@/features/duel/server/duelsPost";
import { readHasPlayed } from "@/features/level-check/server/data/hasPlayed";
import { currentUserId } from "@/server/auth";
import { writeDuel } from "@/server/duelWrite";

/**
 * Whether the signed-in account has played any game, for the mobile app's
 * level check (#792): the same read as the web's `/` makes for its own.
 */
export const GET = duelsGet({ currentUserId, hasPlayed: readHasPlayed });

/**
 * Record a finished or abandoned duel in the signed-in account's word
 * history, for the mobile app: the same write as the web's `recordDuel`
 * server action. The web's copies of the account's data are private to each
 * browser's router, so nothing is expired here: the web shows the app's game
 * on its next load.
 */
export const POST = duelsPost({ currentUserId, writeDuel });
