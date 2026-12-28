import type { GameOverReads } from "@fluency-arcade/core/features/coach/gameOverReads";

/** The app keeps the reads with TanStack Query; no other cache may keep an account's misses. */
const PRIVATE = { "Cache-Control": "private, no-store" };

/**
 * The game over route's GET, for the mobile app, which can't call the web's
 * server action: what game over's coach needs about the items one game
 * missed, each an `item` in the query. The session and the read are passed in
 * so it can be tested without a database (`src/routes/` passes the real ones).
 * 401 for a guest, 404 for a pack or items the read refuses.
 */
export function gameOverGet(deps: {
  currentUserId: (request: Request) => Promise<string | null>;
  /** Null for a pack that isn't one or ids that aren't a list of ids; it checks both. */
  readGameOverReads: (
    userId: string,
    packId: unknown,
    itemIds: unknown,
  ) => Promise<GameOverReads | null>;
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
    const itemIds = new URL(request.url).searchParams.getAll("item");
    const reads = await deps.readGameOverReads(userId, packId, itemIds);

    return reads
      ? Response.json(reads, { headers: PRIVATE })
      : new Response(null, { status: 404, headers: PRIVATE });
  };
}
