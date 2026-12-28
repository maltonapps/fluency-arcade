import { DAILY_ITEMS, DAILY_MIX } from "@fluency-arcade/core/config/game";

import { SpeakerIcon } from "@fluency-arcade/web-ui/components/icons/SpeakerIcon.tsx";
import type { Translator } from "@fluency-arcade/web-ui/i18n/translator.ts";

import { PlayIcon } from "../../components/icons/PlayIcon";
import { Bar, Skeleton } from "../../components/Skeleton";
import { DailyBar } from "./DailyBar";

import u from "@fluency-arcade/web-ui/components/ui/ui.module.css";

import n from "../../components/nav.module.css";
import styles from "../duel/game.module.css";
import l from "./dailyLearn.module.css";

/**
 * The learn screen while `/daily` reads the pack and the account: its bar
 * with the streak's place held, its heading and START QUIZ as they stand,
 * and in each row a flat block where today's item goes, with its PHRASE or
 * WORD tag as the day's mix (`DAILY_MIX`) orders them.
 */
export function DailyLearnSkeleton({ t }: { t: Translator }) {
  return (
    <div className={`${styles.page} ${n.menuScale}`}>
      <div className={n.screen}>
        <Skeleton status={t("nav.loading")}>
          <DailyBar streak={null} />
          <div className={l.learn}>
            <div className={l.heading}>
              <h2 className={l.title}>
                {t("daily.learn.title", { n: DAILY_ITEMS })}
              </h2>
              <span className={l.counts}>
                <Bar width={16} dim />
              </span>
              <span
                className={`${u.button} ${u.outlined} ${l.playAll} ${l.unheard}`}
              >
                <SpeakerIcon on className={l.speakerIcon} />
                {t("daily.learn.playAll")}
              </span>
            </div>
            <ul className={`${u.panel} ${l.list}`}>
              {Array.from({ length: DAILY_ITEMS }, (_, i) => (
                <li key={i} className={l.row}>
                  <span className={l.words}>
                    <Bar width={12} className={l.target} />
                    <Bar width={18} className={l.meaning} />
                  </span>
                  <span className={l.tag}>
                    {t(
                      `daily.kind.${i < DAILY_MIX.phrases ? "phrase" : "word"}`,
                    )}
                  </span>
                </li>
              ))}
            </ul>
            <div className={l.foot}>
              <p className={l.then}>{t("daily.learn.then")}</p>
              <span className={`${u.button} ${u.primary} ${l.start}`}>
                <PlayIcon className={l.playIcon} />
                {t("daily.learn.startQuiz")}
              </span>
            </div>
          </div>
        </Skeleton>
      </div>
    </div>
  );
}
