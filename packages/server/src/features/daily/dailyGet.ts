import type { DailyStatus } from "@fluency-arcade/core/features/daily/daily";

/** The app keeps the status with TanStack Query; no other cache may keep an account's streak. */
const PRIVATE = { "Cache-Control": "private, no-store" };

/**
 * The daily status route's GET, for the mobile app, which can't call the
 * web's `loadDaily` server action: where the signed-in account stands today
 * in the pack's daily challenge. The session and the read are passed in so
 * it can be tested without a database (`src/routes/` passes the real ones).
 * 401 for a guest, who has no streak (ADR 0008), 404 for an unknown pack.
 */
export function dailyGet(deps: {
  currentUserId: (request: Request) => Promise<string | null>;
  isPackId: (id: string) => boolean;
  readDailyStatus: (userId: string, packId: string) => Promise<DailyStatus>;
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

    if (!deps.isPackId(packId)) {
      return new Response(null, { status: 404, headers: PRIVATE });
    }

    return Response.json(await deps.readDailyStatus(userId, packId), {
      headers: PRIVATE,
    });
  };
}
