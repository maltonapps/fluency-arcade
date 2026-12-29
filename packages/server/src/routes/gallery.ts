import { currentUserId } from "../auth.ts";
import { readGallery } from "../features/gallery/data/gallery.ts";
import { galleryGet } from "../features/gallery/galleryGet.ts";

/** The signed-in account's gallery in one pack, for the new website (#1550). */
export const GET = galleryGet({ currentUserId, readGallery });
