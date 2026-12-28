import { galleryTopics } from "@fluency-arcade/core/features/gallery/galleryTopics";
import { shownPackId } from "@fluency-arcade/core/features/language/packCookie";
import { getPackShell, loadPack } from "@fluency-arcade/core/packs/index";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";

import { InScreen } from "@/components/InScreen";
import { AreaFallback } from "@/components/ScreenFallbacks";
import { GalleryScreen } from "@/features/gallery/GalleryScreen";
import { GallerySkeleton } from "@/features/gallery/GallerySkeleton";
import { GalleryView } from "@/features/gallery/GalleryView";
import { GuestGallery } from "@/features/gallery/GuestGallery";
import { loadGallery } from "@/features/gallery/server/data/galleryPage";
import { readChosenPack } from "@/features/language/server/chosenPack";
import { PageFailed } from "@/features/wordbook/PageFailed";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations();

  return {
    title: t("gallery.pageTitle"),
    // Account-only: kept out of search, but crawlable so the noindex is read.
    robots: { index: false },
  };
}

/**
 * The gallery (#1292): the shell is static, its top bar over the page's
 * skeleton; the top bar streams in once the chosen pack and the account are
 * read (ADR 0018), and the frames behind it, in their own hole, once the
 * account's labels are.
 */
export default function GalleryPage() {
  return (
    <Suspense
      fallback={
        <AreaFallback screen="gallery">
          <GallerySkeleton shell />
        </AreaFallback>
      }
    >
      <InScreen>
        <GalleryScreen>
          <Page />
        </GalleryScreen>
      </InScreen>
    </Suspense>
  );
}

async function Page() {
  // Before a language is chosen the page, like the Wordbook, shows the default pack.
  const packId = shownPackId(await readChosenPack());
  const language = getPackShell(packId).meta.target.name;
  // A guest's frames, and how many the skeleton draws: the pack's offered topics, nothing met.
  const blank = galleryTopics(await loadPack(packId), []);

  return (
    <Suspense
      fallback={<GallerySkeleton language={language} frames={blank.length} />}
    >
      <Frames packId={packId}>
        <GuestGallery language={language} topics={blank} />
      </Frames>
    </Suspense>
  );
}

/** An account's frames; `children`, a guest's, when the read finds no account. */
async function Frames({
  packId,
  children,
}: {
  packId: string;
  children: React.ReactNode;
}) {
  let topics;

  try {
    topics = await loadGallery(packId);
  } catch (error) {
    // The Wordbook's load-failed line and RETRY; the cause goes to the server log.
    console.error(error);

    return <PageFailed />;
  }

  return topics ? <GalleryView topics={topics} /> : children;
}
