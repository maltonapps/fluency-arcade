import type { DueCard } from "@fluency-arcade/core/game/fsrs/dueCards";

/** The app keeps the cards with TanStack Query; no other cache may keep an account's word history. */
const PRIVATE = { "Cache-Control": "private, no-store" };

/**
 * The due cards route's GET, for the mobile app, which can't call the web's
 * `loadDueCards` server action: the signed-in account's due cards in the
 * pack, most at risk first (#598), for the draw order at a solo duel's start.
 * The session, the pack check and the read are passed in so it can be tested
 * without a database (`src/routes/` passes the real ones). 401 for a guest, who
 * has no due cards (ADR 0008); none for a pack that isn't one, as the server
 * action answers.
 */
export function dueGet(deps: {
  currentUserId: (request: Request) => Promise<string | null>;
  isPackId: (id: string) => boolean;
  readDueCards: (userId: string, packId: string) => Promise<DueCard[]>;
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
    const cards = deps.isPackId(packId)
      ? await deps.readDueCards(userId, packId)
      : [];

    return Response.json(cards, { headers: PRIVATE });
  };
}
