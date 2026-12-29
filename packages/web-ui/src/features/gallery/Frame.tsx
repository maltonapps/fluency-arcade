"use client";

import type { GalleryTopic } from "@fluency-arcade/core/features/gallery/galleryTopics";
import {
  freshCount,
  isFinished,
  type PaintCutOffs,
  paintCutOffs,
  paintedCells,
} from "@fluency-arcade/core/features/gallery/paintedCells";
import { useState } from "react";
import { useTranslations } from "use-intl";

import { Button } from "../../components/ui/Button.tsx";
import type { GallerySite } from "./gallerySite.ts";
import { Picture } from "./Picture.tsx";
import { PictureDialog } from "./PictureDialog.tsx";

import u from "../../components/ui/ui.module.css";
import m from "../wordbook/parts.module.css";
import g from "./gallery.module.css";

/**
 * One frame of the gallery (#1292): the topic's picture in its wooden frame
 * (gold once every word is painted), a button that opens it big; then the
 * topic's name, its painted words out of all, and STUDY, which opens study
 * mode on the topic, with how many pixels are new since `seen`, the paint of
 * the last visit (null on a first one: the picture is drawn at once). The
 * new pixels draw in when `draws`; otherwise they are only counted.
 */
export function Frame({
  site,
  at,
  seen,
  draws,
}: {
  site: GallerySite;
  at: GalleryTopic;
  seen: PaintCutOffs | null;
  draws: boolean;
}) {
  const t = useTranslations();
  const [open, setOpen] = useState(false);
  const name = t(`topics.names.${at.topic}`);
  const finished = isFinished(at);
  const now = paintCutOffs(at);
  const fresh = freshCount(paintedCells(at.topic, now, seen));
  // The sparkle is for the visit that finds the picture finished, once its last pixels are in.
  const sparkles = finished && fresh > 0;

  return (
    <li className={g.frame}>
      <Button
        className={`${g.wood} ${finished ? g.goldWood : ""}`}
        aria-label={t("gallery.pictureAria", {
          name,
          painted: at.painted,
          words: at.words,
          sketched: at.met - at.painted,
        })}
        onClick={() => {
          setOpen(true);
        }}
      >
        <Picture cells={paintedCells(at.topic, now, draws ? seen : null)} />
        {sparkles && (
          <span className={g.sparkle} aria-hidden="true">
            <span />
            <span />
            <span />
            <span />
          </span>
        )}
      </Button>
      <h2 className={g.name}>{name}</h2>
      <span className={g.line}>
        {finished
          ? t("gallery.finished", { words: at.words })
          : t("gallery.painted", { painted: at.painted, words: at.words })}
      </span>
      <span className={g.studyRow}>
        <site.Link
          href={site.studyHref(at.topic)}
          aria-label={t("wordbook.focus.weakTopicStudyAria", {
            name: name.toLowerCase(),
          })}
          className={`${m.gold} ${g.study}`}
        >
          {t("study.study")}
        </site.Link>
        {fresh > 0 && (
          <span className={g.plus}>
            <span aria-hidden="true">+{fresh}</span>
            <span className={u.srOnly}>
              {t("gallery.freshAria", { n: fresh })}
            </span>
          </span>
        )}
      </span>
      {open && (
        <PictureDialog
          site={site}
          at={at}
          name={name}
          onClose={() => {
            setOpen(false);
          }}
        />
      )}
    </li>
  );
}
