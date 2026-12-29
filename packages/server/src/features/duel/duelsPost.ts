import { saverOf } from "../../playedAs.ts";

/**
 * The duels route's POST, for the mobile app, which can't call the web's
 * server action: the session and the word history write are passed in so it
 * can be tested without a database (`src/routes/` passes the real ones). The
 * session cookie is SameSite=Lax, so another site's page can't send it with
 * a POST; the app sends it by hand. 204 once the write ran (a duel sent twice or one it refuses is
 * dropped quietly, as the server action does), 401 for a guest or 412 for
 * another account's duel (`saverOf`), 400 for a body that isn't JSON.
 */
export function duelsPost(deps: {
  currentUserId: (request: Request) => Promise<string | null>;
  /** Checks the duel itself, and keeps nothing it refuses. */
  writeDuel: (userId: string, input: unknown) => Promise<unknown>;
}) {
  return async function POST(request: Request) {
    const userId = await saverOf(deps.currentUserId, request);

    if (userId instanceof Response) {
      return userId;
    }

    let input: unknown;

    try {
      input = await request.json();
    } catch {
      return new Response(null, { status: 400 });
    }

    await deps.writeDuel(userId, input);

    return new Response(null, { status: 204 });
  };
}
