import {
  type GalleryTopic,
  galleryTopics,
} from "@fluency-arcade/core/features/gallery/galleryTopics";
import { labelItems } from "@fluency-arcade/core/features/wordbook/wordbookLabels";
import { isPackId, loadPack } from "@fluency-arcade/core/packs/index";

import { readAnswerRows } from "../../study/data/due.ts";

/**
 * An account's gallery in one pack (#1292): each offered topic's words, met
 * and painted, from the labels the Wordbook gives its items (#590), worked
 * out from its round log on read. It needs the labels alone, so it reads no
 * item stats, as the Wordbook does. Null for a pack the server doesn't know;
 * the caller has read the session.
 */
export async function readGallery(
  userId: string,
  packId: unknown,
): Promise<GalleryTopic[] | null> {
  if (!isPackId(packId)) {
    return null;
  }

  const [pack, answers] = await Promise.all([
    loadPack(packId),
    readAnswerRows(userId, packId),
  ]);

  return galleryTopics(pack, labelItems(answers, new Date()));
}
