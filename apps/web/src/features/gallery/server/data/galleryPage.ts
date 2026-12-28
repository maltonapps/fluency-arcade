import {
  type GalleryTopic,
  galleryTopics,
} from "@fluency-arcade/core/features/gallery/galleryTopics";
import { isPackId, loadPack } from "@fluency-arcade/core/packs/index";
import { WORDBOOK_TAG } from "@fluency-arcade/server/cacheTags";
import { cacheLife, cacheTag } from "next/cache";

import { readLabelledItems } from "@/features/wordbook/server/labelledItems";
import { signedInUserId } from "@/server/signedIn";

import "server-only";

/**
 * The signed-in account's gallery in one pack (#1292): each offered topic's
 * words, met and painted, from the Wordbook's labels. Kept like the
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

  if (!userId || !isPackId(packId)) {
    return null;
  }

  const [pack, items] = await Promise.all([
    loadPack(packId),
    readLabelledItems(userId, packId),
  ]);

  return galleryTopics(pack, items);
}
