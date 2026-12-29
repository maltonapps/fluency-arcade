"use client";

import type { GalleryTopic } from "@fluency-arcade/core/features/gallery/galleryTopics";
import {
  isFinished,
  paintCutOffs,
  paintedCells,
  wordStates,
} from "@fluency-arcade/core/features/gallery/paintedCells";
import { useTranslations } from "use-intl";

import { Dialog } from "../../components/ui/Dialog.tsx";
import type { GallerySite } from "./gallerySite.ts";
import { Picture } from "./Picture.tsx";

import m from "../wordbook/parts.module.css";
import g from "./gallery.module.css";

/**
 * A frame's picture opened big (#1292): the picture, its topic's words in
 * three counts (painted, sketched, blank) and STUDY, which opens study mode
 * on the topic. Nothing draws in here: the frame behind it has shown what is new.
 */
export function PictureDialog({
  site,
  at,
  name,
  onClose,
}: {
  site: GallerySite;
  at: GalleryTopic;
  /** The topic's name, the dialog's title. */
  name: string;
  onClose: () => void;
}) {
  const t = useTranslations();
  const counts = wordStates(at);

  return (
    <Dialog
      title={name}
      closeLabel={t("gallery.close")}
      onClose={onClose}
      className={g.dialog}
    >
      <div className={g.opened}>
        <span className={`${g.wood} ${isFinished(at) ? g.goldWood : ""}`}>
          <Picture cells={paintedCells(at.topic, paintCutOffs(at), null)} />
        </span>
        <ul className={g.counts}>
          {(["painted", "sketched", "blank"] as const).map((state) => (
            <li key={state} className={g.count}>
              <span className={`${g.swatch} ${g[state]}`} aria-hidden="true" />
              {t(`gallery.counts.${state}`, { n: counts[state] })}
            </li>
          ))}
        </ul>
        <site.Link
          href={site.studyHref(at.topic)}
          aria-label={t("wordbook.focus.weakTopicStudyAria", {
            name: name.toLowerCase(),
          })}
          className={`${m.gold} ${g.study}`}
        >
          {t("study.study")}
        </site.Link>
      </div>
    </Dialog>
  );
}
