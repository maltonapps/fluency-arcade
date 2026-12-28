import type { GalleryTopic } from "@fluency-arcade/core/features/gallery/galleryTopics";
import {
  isFinished,
  paintCutOffs,
} from "@fluency-arcade/core/features/gallery/paintedCells";
import {
  parseSeen,
  seenText,
} from "@fluency-arcade/core/features/gallery/seenPaint";
import { useEffect } from "react";
import { useTranslations } from "use-intl";

import { useReduceMotion } from "@/lib/useReduceMotion";

import { Frame } from "./Frame";
import { FrameGrid } from "./FrameGrid";
import { GalleryHead } from "./GalleryHead";
import type { GalleryLayout } from "./galleryLayout";
import { writeSeen } from "./storedSeen";
import { useDrawClock } from "./useDrawClock";
import { useStudyTopic } from "./useStudyTopic";

/**
 * An account's gallery in one pack: the language and how many pictures are
 * finished, then a frame per offered topic, in the topics' order. `raw` is
 * what was stored at the last visit, held by `GalleryPage` until the screen
 * is left; this visit's paint is stored in its place under `storeKey`.
 */
export function GalleryFrames({
  topics,
  language,
  layout,
  storeKey,
  raw,
}: {
  topics: readonly GalleryTopic[];
  language: string;
  layout: GalleryLayout;
  storeKey: string;
  raw: string | null;
}) {
  const t = useTranslations();
  const elapsed = useDrawClock(useReduceMotion());
  const study = useStudyTopic();
  const seen = parseSeen(raw);
  const now = seenText(
    Object.fromEntries(topics.map((at) => [at.topic, paintCutOffs(at)])),
  );

  useEffect(() => {
    void writeSeen(storeKey, now);
  }, [storeKey, now]);

  return (
    <>
      <GalleryHead
        language={language}
        done={t("gallery.done", {
          done: topics.filter(isFinished).length,
          of: topics.length,
        })}
        layout={layout}
      />
      <FrameGrid
        items={topics}
        layout={layout}
        label={t("gallery.framesLabel")}
      >
        {(at) => (
          <Frame
            at={at}
            seen={seen[at.topic] ?? null}
            elapsed={elapsed}
            layout={layout}
            onStudy={() => study(at.topic)}
          />
        )}
      </FrameGrid>
    </>
  );
}
