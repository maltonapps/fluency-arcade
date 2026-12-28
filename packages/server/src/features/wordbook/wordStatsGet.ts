import { installedAppGames } from "@fluency-arcade/core/features/wordbook/installedAppGames";
import type { WordbookDetail } from "@fluency-arcade/core/features/wordbook/wordbook";

import { lockDetail } from "../../premium/server/lockedStats.ts";

/** TanStack Query keeps the stats in the browser; no other cache may keep an account's stats. */
const PRIVATE = { "Cache-Control": "private, no-store" };

/**
 * The word stats route's GET, with the session and round log reads passed in
 * so it can be tested without a database (`route.ts` passes the real ones).
 * 200 with the opened row's stats, and the `games` the app builds already
 * installed read (`installedAppGames`) until every install has #1049; 401 for a guest, 404 for an unknown pack,
 * an item that isn't in it or one the account never answered.
 */
export function wordStatsGet(read: {
  currentUserId: (request: Request) => Promise<string | null>;
  /** Whether the account's premium stats are locked in the pack (#1435). */
  readStatsLock: (userId: string, packId: unknown) => Promise<boolean>;
  /** Null for an unknown pack or item, which it checks, or an item never answered. */
  loadWordbookItem: (
    userId: string,
    packId: unknown,
    itemId: unknown,
  ) => Promise<WordbookDetail | null>;
}) {
  return async function GET(
    request: Request,
    ctx: { params: Promise<{ packId: string; itemId: string }> },
  ) {
    // Read once: a second session lookup would slow every open and prefetch.
    const userId = await read.currentUserId(request);

    if (!userId) {
      return new Response(null, { status: 401, headers: PRIVATE });
    }

    const { packId, itemId } = await ctx.params;
    const [stats, locked] = await Promise.all([
      read.loadWordbookItem(userId, packId, itemId),
      read.readStatsLock(userId, packId),
    ]);

    if (!stats) {
      return new Response(null, { status: 404, headers: PRIVATE });
    }

    const detail = locked ? lockDetail(stats) : stats;

    return Response.json(
      { ...detail, games: installedAppGames(detail.answers) },
      { headers: PRIVATE },
    );
  };
}
