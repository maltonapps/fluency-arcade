"use client";

import { dayDateText } from "@fluency-arcade/core/lib/dayText";
import { useLocale, useTranslations } from "use-intl";

import { useInBrowser } from "../../lib/useInBrowser.ts";

import s from "./wordStatsPage.module.css";

/** A day on a server-rendered page: when it was (ms), and the server's clock when it read the data. */
export type ServerDay = { at: number; serverNow: number };

/**
 * A day as TODAY or "18 DEC" by the player's calendar, as the opened Wordbook
 * row shows it: the server's for the first render (its time zone, UTC on
 * Vercel), then the browser's once the page is hydrated.
 */
export function usePlayerDay({ at, serverNow }: ServerDay): string {
  const t = useTranslations();
  const lang = useLocale();
  const inBrowser = useInBrowser();

  return dayDateText(
    new Date(at),
    lang,
    t,
    inBrowser ? undefined : new Date(serverNow),
  );
}

/** A day under a chart, by the player's calendar. */
export function PlayerDay({ day }: { day: ServerDay }) {
  return usePlayerDay(day);
}

/** LAST SEEN and the day of the item's last answer, by the player's calendar. */
export function LastSeen({ day }: { day: ServerDay }) {
  const t = useTranslations();

  return (
    <span className={s.scorePart}>
      {t("wordStats.lastSeen", { day: usePlayerDay(day) })}
    </span>
  );
}
