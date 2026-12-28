import {
  type GalleryTopic,
  galleryTopics,
} from "@fluency-arcade/core/features/gallery/galleryTopics";
import type { WordbookGroups } from "@fluency-arcade/core/features/wordbook/wordbook";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";

/** The gallery's topics from the account's Wordbook, whose groups hold every item the app was sent. */
export const bookTopics = (
  pack: LanguagePack,
  groups: WordbookGroups["groups"],
): GalleryTopic[] => galleryTopics(pack, Object.values(groups).flat());
