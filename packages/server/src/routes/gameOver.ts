import { gameOverGet } from "@/features/coach/server/gameOverGet";
import { readGameOverReads } from "@/features/coach/server/gameOverReads";
import { currentUserId } from "@/server/auth";

/**
 * What game over's coach needs about the items one game missed, for the
 * mobile app: the same read as the web's `loadGameOverReads` server action.
 */
export const GET = gameOverGet({ currentUserId, readGameOverReads });
