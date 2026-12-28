import type { StoryRead } from "@fluency-arcade/core/features/story/storyRead";

/** The app keeps story progress with TanStack Query; no other cache may keep an account's. */
const PRIVATE = { "Cache-Control": "private, no-store" };

/**
 * The story route's GET, for the mobile app, which can't read the web's
 * server-side story progress: the scenes the signed-in account has cleared
 * in the pack, and its scenes' word notes for WORDS (#782). The session and
 * the read are passed in so it can be tested without a database
 * (`src/routes/` passes the real ones). 401 for a guest, who keeps no
 * progress (ADR 0008), 404 for an unknown pack.
 */
export function storyGet(deps: {
  currentUserId: (request: Request) => Promise<string | null>;
  isPackId: (id: string) => boolean;
  readStory: (userId: string, packId: string) => Promise<StoryRead>;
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

    return Response.json(await deps.readStory(userId, packId), {
      headers: PRIVATE,
    });
  };
}
