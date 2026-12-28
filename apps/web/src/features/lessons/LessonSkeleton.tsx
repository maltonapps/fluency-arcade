import { WORD_LESSON } from "@fluency-arcade/core/config/game";
import { getTranslations } from "next-intl/server";

import { SpeakerIcon } from "@fluency-arcade/web-ui/components/icons/SpeakerIcon.tsx";

import { Bar, Skeleton } from "../../components/Skeleton";
import { LessonBar } from "./LessonBar";

import u from "@fluency-arcade/web-ui/components/ui/ui.module.css";

import n from "../../components/nav.module.css";
import l from "../daily/dailyLearn.module.css";
import styles from "../duel/game.module.css";
import c from "./lessons.module.css";

/**
 * A lesson's fallback while its page reads the chosen pack and the topic:
 * the bar with its strip and count waiting, MEET 5 WORDS' heading and START
 * as they stand, and five row blocks where the words go, in the list's real
 * classes. The static shell can't know the topic or its words.
 */
export async function LessonSkeleton() {
  const t = await getTranslations();

  return (
    <div className={`${styles.page} ${n.menuScale}`}>
      <div className={n.screen}>
        <Skeleton status={t("nav.loading")}>
          <LessonBar lesson={null} />
          <div className={c.main}>
            <div className={c.meetHead}>
              <h2 className={c.heading}>
                {t("lessons.meet", { n: WORD_LESSON.words })}
              </h2>
              <span
                className={`${u.button} ${u.outlined} ${l.playAll} ${c.playAll} ${l.unheard}`}
              >
                <SpeakerIcon on className={l.speakerIcon} />
                {t("daily.learn.playAll")}
              </span>
            </div>
            <ul className={`${u.panel} ${l.list} ${c.words}`}>
              {Array.from({ length: WORD_LESSON.words }, (_, i) => (
                <li key={i} className={`${l.row} ${c.row}`}>
                  <span className={l.words}>
                    <Bar width={8} className={`${l.target} ${c.word}`} />
                    <Bar width={14} className={l.meaning} />
                  </span>
                </li>
              ))}
            </ul>
            <span className={`${u.button} ${u.primary} ${u.menuSize} ${c.go}`}>
              {t("lessons.start")}
            </span>
          </div>
        </Skeleton>
      </div>
    </div>
  );
}
