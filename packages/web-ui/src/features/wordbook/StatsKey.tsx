"use client";

import { useTranslations } from "use-intl";

import { MissCross } from "./GameMarker.tsx";

import s from "./wordStatsPage.module.css";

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
