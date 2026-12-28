"use client";

import {
  langText,
  mainMeaning,
  targetText,
} from "@fluency-arcade/core/game/types";
import type { Item, PackShell } from "@fluency-arcade/core/packs/types";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

import { LangSpan } from "@fluency-arcade/web-ui/components/LangSpan.tsx";

import { MissCross } from "./GameMarker";
import { LabelTag } from "./LabelTag";
import { LastSeen } from "./PlayerDay";
import type { WordStatsData } from "./server/data/wordStatsPage";

import s from "./wordStatsPage.module.css";

/**
 * Targets this long or longer (phrases, a grammar item's forms) are set a
 * size smaller, to fit their two lines. Measured over every pack: the
 * shortest that wraps to three lines at full size is 30 characters
 * ("Hable más despacio, por favor." in the 240px column), and none does
 * at the smaller size; 28 leaves room.
 */
const LONG_TARGET = 28;

/** A word stats page's lavender frame and white card, as an opened Wordbook row's, with its head over `children`. */
export function WordStatsFrame({
  head,
  children,
}: {
  head: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className={s.frame}>
      <article className={s.card}>
        {head}
        {children}
      </article>
    </div>
  );
}

/**
 * The word, its meaning (two lines, all of it in its title) and its label,
 * then its all-time counts and the day it was last answered.
 */
export function WordStatsHead({
  pack,
  item,
  stats,
}: {
  pack: PackShell;
  item: Item;
  stats: WordStatsData;
}) {
  const t = useTranslations();
  const meaning = mainMeaning(item);

  return (
    <>
      <div className={s.head}>
        <h2
          className={
            item.target.length >= LONG_TARGET
              ? `${s.word} ${s.wordLong}`
              : s.word
          }
        >
          <LangSpan t={targetText(pack.meta.target, item)} />
        </h2>
        <span className={s.meaning} title={meaning}>
          <LangSpan t={langText(pack.meta.base, meaning)} />
        </span>
        <LabelTag label={stats.label} />
      </div>
      <p className={s.score}>
        <span className={s.scorePart}>
          {t("wordStats.score", { right: stats.right, total: stats.total })}
        </span>
        <span className={s.scoreDot}>{t("wordStats.scoreDot")}</span>
        <LastSeen
          day={{ at: stats.lastAt.getTime(), serverNow: stats.at.getTime() }}
        />
      </p>
    </>
  );
}

/** The charts' key: higher is slower, ✕ is a miss. */
export function StatsKey() {
  const t = useTranslations();

  return (
    <p className={s.key}>
      <span className={s.keyItem}>
        <span className={s.swatch} />
        {t("wordStats.keySlower")}
      </span>
      <span className={s.keyItem}>
        <MissCross />
        {t("wordStats.keyMissed")}
      </span>
    </p>
  );
}
