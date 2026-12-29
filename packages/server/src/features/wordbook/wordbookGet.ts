import { withoutTimes } from "@fluency-arcade/core/features/wordbook/withoutTimes";
import type { AppWordbook } from "@fluency-arcade/core/features/wordbook/wordbook";

import { lockBoards } from "../premium/lockedStats.ts";

/** The app keeps the Wordbook with TanStack Query; no other cache may keep an account's words. */
const PRIVATE = { "Cache-Control": "private, no-store" };

/**
 * The Wordbook route's GET, for the mobile app and the web's word mix: every
 * item of the account's Wordbook in the pack, grouped by label, with FOCUS
 * TODAY and PROGRESS.
 * The session and the read are passed in so it can be tested without a
 * database (`src/routes/` passes the real ones). 401 for a guest, who has no
 * Wordbook (ADR 0008), 404 for a pack the read doesn't know.
 */
export function wordbookGet(deps: {
  currentUserId: (request: Request) => Promise<string | null>;
  /** Whether the account's premium stats are locked in the pack (#1435). */
  readStatsLock: (userId: string, packId: unknown) => Promise<boolean>;
  /** Null for a pack it doesn't know; it checks the pack. */
  readAppWordbook: (
    userId: string,
    packId: unknown,
  ) => Promise<AppWordbook | null>;
}) {
  return async function GET(
    request: Request,
    ctx: { params: Promise<{ packId: string }> },
  ) {
    const userId = await deps.currentUserId(request);

    if (!userId) {
      return new Response(null, { status: 401, headers: PRIVATE });
    }

    const { packId } = await ctx.params;
    const [read, locked] = await Promise.all([
      deps.readAppWordbook(userId, packId),
      deps.readStatsLock(userId, packId),
    ]);

    if (!read) {
      return new Response(null, { status: 404, headers: PRIVATE });
    }

    const book: AppWordbook = locked
      ? {
          ...read,
          book: withoutTimes(read.book),
          boards: lockBoards(read.boards),
        }
      : read;

    return Response.json(book, { headers: PRIVATE });
  };
}
