"use client";

import type { DailyItem } from "@fluency-arcade/core/features/daily/dailySet";
import Link from "next/link";
import { useFormatter, useTranslations } from "next-intl";

import { SpeakerIcon } from "@fluency-arcade/web-ui/components/icons/SpeakerIcon.tsx";
import { packVars } from "@fluency-arcade/web-ui/components/packVars.ts";
import {
  Button,
  buttonClass,
} from "@fluency-arcade/web-ui/components/ui/Button.tsx";

import { PlayIcon } from "../../components/icons/PlayIcon";
import { useChosenPack } from "../language/ChosenPack";
import { DailyBar } from "./DailyBar";
import { DailyItemRow } from "./DailyItemRow";
import { useSayItems } from "./useSayItems";

import u from "@fluency-arcade/web-ui/components/ui/ui.module.css";

import n from "../../components/nav.module.css";
import styles from "../duel/game.module.css";
import l from "./dailyLearn.module.css";

/**
 * `/daily`'s learn screen (round 60, option A · Phrase list): today's items
 * in order, each with a speaker once a voice for the pack's language is
 * known, PLAY ALL, and START QUIZ, which opens the Daily duel (`/daily/quiz`). Nothing is
 * kept for this step.
 */
export function DailyLearn({
  items,
  day,
  streak,
}: {
  items: DailyItem[];
  /** The UTC day of the set. */
  day: string;
  streak: number;
}) {
  const t = useTranslations();
  const format = useFormatter();
  const shell = useChosenPack();
  const { saying, canSay, sayOne, sayAll } = useSayItems(items, shell);
  const phrases = items.filter((i) => i.kind === "phrase").length;
  const counts = [
    ...(phrases > 0 ? [t("daily.learn.phrases", { n: phrases })] : []),
    t("daily.learn.words", { n: items.length - phrases }),
  ].join(" · ");
  // The board's order, "Mon 14 Dec", whatever order the locale gives the parts.
  const at = new Date(`${day}T00:00:00Z`);
  const date = t("daily.learn.date", {
    weekday: format.dateTime(at, { weekday: "short", timeZone: "UTC" }),
    day: format.dateTime(at, { day: "numeric", timeZone: "UTC" }),
    month: format.dateTime(at, { month: "short", timeZone: "UTC" }),
  });

  return (
    <div className={`${styles.page} ${n.menuScale}`} style={packVars(shell)}>
      <div className={n.screen}>
        <DailyBar streak={streak} />
        <main className={l.learn}>
          <div className={l.heading}>
            <h2 className={l.title}>
              {t("daily.learn.title", { n: items.length })}
            </h2>
            <span className={l.counts}>
              {counts}
              <span className={l.date}> · {date}</span>
            </span>
            {/* Laid out before a voice is known, hidden, so the heading doesn't move when it shows. */}
            <Button
              variant="outlined"
              className={`${l.playAll} ${canSay ? "" : l.unheard}`}
              onClick={sayAll}
              disabled={!canSay}
            >
              <SpeakerIcon on className={l.speakerIcon} />
              {t("daily.learn.playAll")}
            </Button>
          </div>
          <ul
            className={`${u.panel} ${l.list}`}
            aria-label={t("daily.learn.listAria")}
          >
            {items.map((item) => (
              <DailyItemRow
                key={item.id}
                item={item}
                pack={shell}
                saying={saying === item.id}
                onSay={canSay ? () => sayOne(item.id) : undefined}
              />
            ))}
          </ul>
          <div className={l.foot}>
            <p className={l.then}>{t("daily.learn.then")}</p>
            <Link
              href="/daily/quiz"
              className={buttonClass(l.start, "primary")}
            >
              <PlayIcon className={l.playIcon} />
              {t("daily.learn.startQuiz")}
            </Link>
          </div>
        </main>
      </div>
    </div>
  );
}
