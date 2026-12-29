import type { GalleryTopic } from "@fluency-arcade/core/features/gallery/galleryTopics";
import type { PackShell } from "@fluency-arcade/core/packs/types";
import { Suspense, use } from "react";
import { useTranslations } from "use-intl";

import { GallerySkeleton } from "@fluency-arcade/web-ui/features/gallery/GallerySkeleton.tsx";
import { GalleryView } from "@fluency-arcade/web-ui/features/gallery/GalleryView.tsx";

import { type GameApp, practiceUrl } from "../account/gameApp";
import { PageFailed } from "../account/PageFailed";

type Read = Promise<GalleryTopic[] | "failed">;

function Frames({
  pack,
  app,
  account,
  reading,
}: {
  pack: PackShell;
  app: GameApp;
  account: string;
  reading: Read;
}) {
  const topics = use(reading);

  return topics === "failed" ? (
    <PageFailed />
  ) : (
    <GalleryView
      site={{ Link: "a", studyHref: (topic) => practiceUrl(app, { topic }) }}
      pack={pack}
      account={account}
      topics={topics}
    />
  );
}

/** The gallery (#1292) of a signed-in player: today's, behind its skeleton until its read arrives. */
export function GalleryPage({
  frames,
  ...props
}: {
  pack: PackShell;
  app: GameApp;
  /** The player's id. */
  account: string;
  reading: Read;
  /** How many topics the course offers. */
  frames: number;
}) {
  const t = useTranslations();

  return (
    <Suspense
      fallback={
        <GallerySkeleton
          t={t}
          language={props.pack.meta.target.name}
          frames={frames}
        />
      }
    >
      <Frames {...props} />
    </Suspense>
  );
}
