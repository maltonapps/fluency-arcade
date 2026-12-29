import { saverOf } from "../../playedAs.ts";

/** The app keeps the best with TanStack Query; no other cache may keep an account's best. */
const PRIVATE = { "Cache-Control": "private, no-store" };

type Ctx = { params: Promise<{ packId: string; minigameId: string }> };

/**
 * The best score route's GET, for the mobile app: the signed-in account's
 * best in one minigame of a pack, 0 when it has none yet. The session and the
 * read are passed in so it can be tested without a database (`src/routes/`
 * passes the real ones). 401 for a guest, 404 for an unknown pack.
 */
export function bestGet(deps: {
  currentUserId: (request: Request) => Promise<string | null>;
  isPackId: (id: string) => boolean;
  readBests: (
    userId: string,
    packId: string,
  ) => Promise<Partial<Record<string, number>>>;
}) {
  return async function GET(request: Request, ctx: Ctx) {
    const userId = await deps.currentUserId(request);

    if (!userId) {
      return new Response(null, { status: 401, headers: PRIVATE });
    }

    const { packId, minigameId } = await ctx.params;

    if (!deps.isPackId(packId)) {
      return new Response(null, { status: 404, headers: PRIVATE });
    }

    const bests = await deps.readBests(userId, packId);

    return Response.json(
      { best: bests[minigameId] ?? 0 },
      { headers: PRIVATE },
    );
  };
}

/**
 * The best score route's PUT, for the mobile app, which can't call the web's
 * server action: saves `{ score }` as the account's best in the path's pack
 * and minigame (the write checks all three and keeps the higher). 204 once
 * saved, 401 for a guest or 412 for another account's score (`saverOf`), 400
 * for a body that isn't JSON or a best the write refuses. The session cookie is SameSite=Lax, so another site's page can't
 * send it with a PUT; the app sends it by hand.
 */
export function bestPut(deps: {
  currentUserId: (request: Request) => Promise<string | null>;
  /** False for an entry it refuses. */
  writeBest: (userId: string, entry: unknown) => Promise<boolean>;
}) {
  return async function PUT(request: Request, ctx: Ctx) {
    const userId = await saverOf(deps.currentUserId, request);

    if (userId instanceof Response) {
      return userId;
    }

    const { packId, minigameId } = await ctx.params;
    let body: unknown;

    try {
      body = await request.json();
    } catch {
      return new Response(null, { status: 400 });
    }

    const score =
      body && typeof body === "object" && "score" in body
        ? body.score
        : undefined;

    const saved = await deps.writeBest(userId, { packId, minigameId, score });

    return new Response(null, { status: saved ? 204 : 400 });
  };
}
