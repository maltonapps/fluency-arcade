import { missedListsFor } from "./missedListsFor.ts";

/** The app keeps the lists with TanStack Query; no other cache may keep an account's misses. */
const PRIVATE = { "Cache-Control": "private, no-store" };

/**
 * The missed lists route's GET, for the mobile app, which can't call the
 * web's `loadMissedLists` server action: the signed-in account's missed items
 * in the pack for each prompt kind asked for (each a `kind` in the query),
 * for comebacks. Checked as the server action checks them
 * (`missedListsFor`). The session, the pack check and the read are passed in
 * so it can be tested without a database (`src/routes/` passes the real ones).
 * 401 for a guest, who has no missed items (ADR 0008).
 */
export function missedGet(
  deps: Parameters<typeof missedListsFor>[3] & {
    currentUserId: (request: Request) => Promise<string | null>;
  },
) {
  return async function GET(
    request: Request,
    ctx: { params: Promise<{ packId: string }> },
  ) {
    const userId = await deps.currentUserId(request);

    if (!userId) {
      return new Response(null, { status: 401, headers: PRIVATE });
    }

    const { packId } = await ctx.params;
    const kinds = new URL(request.url).searchParams.getAll("kind");

    return Response.json(await missedListsFor(userId, packId, kinds, deps), {
      headers: PRIVATE,
    });
  };
}
