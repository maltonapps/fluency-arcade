import { galleryFromJson } from "@fluency-arcade/core/features/gallery/galleryJson";
import type { GalleryTopic } from "@fluency-arcade/core/features/gallery/galleryTopics";
import { galleryAddress } from "@fluency-arcade/core/lib/apiAddresses";

import { type AccountRead, orFailed } from "../account/accountApi.ts";

/** The gallery of the player `read` reads as: each topic's words, met and painted. */
export const readGallery = (
  read: AccountRead,
  packId: string,
): Promise<GalleryTopic[] | "failed"> =>
  orFailed(read(galleryAddress(packId), galleryFromJson));
