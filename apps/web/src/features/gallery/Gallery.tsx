"use client";

import type { GalleryTopic } from "@fluency-arcade/core/features/gallery/galleryTopics";
import Link from "next/link";

import type { GallerySite } from "@fluency-arcade/web-ui/features/gallery/gallerySite.ts";
import { GalleryView } from "@fluency-arcade/web-ui/features/gallery/GalleryView.tsx";

import { useMenuScreen } from "../../components/MenuScreen";
import { practiceHref } from "../progress-page/practiceHref";

/** This site's parts of the gallery. */
const webGallery: GallerySite = {
  Link,
  studyHref: (topic) => practiceHref({ topic }),
};

/** An account's gallery in the chosen pack (`GalleryView`). */
export function Gallery({ topics }: { topics: readonly GalleryTopic[] }) {
  const { pack, account } = useMenuScreen();

  return (
    <GalleryView
      site={webGallery}
      pack={pack}
      // The page gives this view to an account only.
      account={account.user?.id ?? ""}
      topics={topics}
    />
  );
}
