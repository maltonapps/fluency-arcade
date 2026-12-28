/** The app keeps the answer with TanStack Query; no other cache may keep an account's. */
const PRIVATE = { "Cache-Control": "private, no-store" };

/**
 * The duels route's GET, for the mobile app's level check (#792): whether
 * the signed-in account has any game in its word history, the same read
 * as the web's `/` makes. The session and the read are passed in so it can
 * be tested without a database (`src/routes/` passes the real ones). 401 for
 * a guest.
 */
export function duelsGet(deps: {
  currentUserId: (request: Request) => Promise<string | null>;
  hasPlayed: (userId: string) => Promise<boolean>;
}) {
  return async function GET(request: Request) {
    const userId = await deps.currentUserId(request);

    if (!userId) {
      return new Response(null, { status: 401, headers: PRIVATE });
    }

    return Response.json(
      { played: await deps.hasPlayed(userId) },
      { headers: PRIVATE },
    );
  };
}
