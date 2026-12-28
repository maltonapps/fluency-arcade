import type { Premium } from "@fluency-arcade/core/features/premium/premium";

/** The app keeps the answer with TanStack Query; no other cache may keep an account's premium. */
const PRIVATE = { "Cache-Control": "private, no-store" };

/**
 * The premium route's GET, for the mobile app: whether premium shows and the
 * signed-in account has it. It takes nothing from the request but the
 * session, so an account only ever reads its own. The session and the read
 * are passed in so it can be tested without a database (`src/routes/` passes the
 * real ones). 401 for a guest.
 */
export function premiumGet(deps: {
  currentUserId: (request: Request) => Promise<string | null>;
  readPremium: (userId: string) => Promise<Premium>;
}) {
  return async function GET(request: Request) {
    const userId = await deps.currentUserId(request);

    if (!userId) {
      return new Response(null, { status: 401, headers: PRIVATE });
    }

    return Response.json(await deps.readPremium(userId), { headers: PRIVATE });
  };
}
