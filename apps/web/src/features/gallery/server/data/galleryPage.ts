import type { GalleryTopic } from "@fluency-arcade/core/features/gallery/galleryTopics";
import { WORDBOOK_TAG } from "@fluency-arcade/server/cacheTags";
import { readGallery } from "@fluency-arcade/server/features/gallery/data/gallery";
import { cacheLife, cacheTag } from "next/cache";

import { signedInUserId } from "@/server/signedIn";

import "server-only";

/**
 * The signed-in account's gallery in one pack (`readGallery`), kept like the
 * Wordbook's reads (`loadWordbookGroups`): private to this browser for a few
 * minutes, cleared by a duel recorded (`WORDBOOK_TAG`). Null for a guest or
 * a pack the server doesn't know.
 */
export async function loadGallery(
  packId: string,
): Promise<GalleryTopic[] | null> {
  "use cache: private";
  cacheLife("minutes");
  cacheTag(WORDBOOK_TAG);

  const userId = await signedInUserId();

  return userId ? readGallery(userId, packId) : null;
}
