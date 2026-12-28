"use client";

import type { GalleryTopic } from "@fluency-arcade/core/features/gallery/galleryTopics";
import {
  isFinished,
  paintCutOffs,
} from "@fluency-arcade/core/features/gallery/paintedCells";
import { seenText } from "@fluency-arcade/core/features/gallery/seenPaint";
import { useTranslations } from "next-intl";

import { useMenuScreen } from "../../components/MenuScreen";
import { Frame } from "./Frame";
import { GalleryHead } from "./GalleryHead";
import { useSeenPaint } from "./useSeenPaint";

import g from "./gallery.module.css";

/**
 * An account's gallery in the chosen pack (#1292): the pack's language and
 * how many pictures are finished, then a frame per offered topic, in the
 * topics' order, so no frame moves from visit to visit.
 */
export function GalleryView({ topics }: { topics: readonly GalleryTopic[] }) {
  const t = useTranslations();
  const { pack, account } = useMenuScreen();
  const { seen, draws } = useSeenPaint(
    // The page gives this view to an account only.
    account.user?.id ?? "",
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
            at={at}
            seen={seen[at.topic] ?? null}
            draws={draws}
          />
        ))}
      </ul>
    </>
  );
}
