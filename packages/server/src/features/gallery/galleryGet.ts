import type { GalleryTopic } from "@fluency-arcade/core/features/gallery/galleryTopics";

/** No cache may keep an account's words. */
const PRIVATE = { "Cache-Control": "private, no-store" };

/**
 * The gallery route's GET, for the new website: each topic the pack offers,
 * with its words met and painted (`galleryFromJson` reads it). The session
 * and the read are passed in so it can be tested without a database
 * (`src/routes/` passes the real ones). 401 for a guest, 404 for a pack the
 * read doesn't know.
 */
export function galleryGet(deps: {
  currentUserId: (request: Request) => Promise<string | null>;
  /** Null for a pack it doesn't know; it checks the pack. */
  readGallery: (
    userId: string,
    packId: unknown,
  ) => Promise<GalleryTopic[] | null>;
}) {
  return async function GET(
    request: Request,
    ctx: { params: Promise<{ packId: string }> },
  ) {
    const userId = await deps.currentUserId(request);

    if (!userId) {
      return new Response(null, { status: 401, headers: PRIVATE });
    }

    const topics = await deps.readGallery(userId, (await ctx.params).packId);

    return topics
      ? Response.json({ topics }, { headers: PRIVATE })
      : new Response(null, { status: 404, headers: PRIVATE });
  };
}
