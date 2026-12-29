"use client";

import type { GalleryTopic } from "@fluency-arcade/core/features/gallery/galleryTopics";
import {
  isFinished,
  paintCutOffs,
} from "@fluency-arcade/core/features/gallery/paintedCells";
import { seenText } from "@fluency-arcade/core/features/gallery/seenPaint";
import type { PackShell } from "@fluency-arcade/core/packs/types";
import { useTranslations } from "use-intl";

import { Frame } from "./Frame.tsx";
import { GalleryHead } from "./GalleryHead.tsx";
import type { GallerySite } from "./gallerySite.ts";
import { useSeenPaint } from "./useSeenPaint.ts";

import g from "./gallery.module.css";

/**
 * An account's gallery in the chosen pack (#1292): the pack's language and
 * how many pictures are finished, then a frame per offered topic, in the
 * topics' order, so no frame moves from visit to visit.
 */
export function GalleryView({
  site,
  pack,
  account,
  topics,
}: {
  site: GallerySite;
  pack: PackShell;
  /** The player's id: whose last visit this browser remembers. */
  account: string;
  topics: readonly GalleryTopic[];
}) {
  const t = useTranslations();
  const { seen, draws } = useSeenPaint(
    account,
    pack.meta.id,
    seenText(
      Object.fromEntries(topics.map((at) => [at.topic, paintCutOffs(at)])),
    ),
  );

  return (
    <>
      <GalleryHead
        language={pack.meta.target.name}
        done={t("gallery.done", {
          done: topics.filter(isFinished).length,
          of: topics.length,
        })}
      />
      <ul className={g.frames} aria-label={t("gallery.framesLabel")}>
        {topics.map((at) => (
          <Frame
            key={at.topic}
            site={site}
            at={at}
            seen={seen[at.topic] ?? null}
            draws={draws}
          />
        ))}
      </ul>
    </>
  );
}
