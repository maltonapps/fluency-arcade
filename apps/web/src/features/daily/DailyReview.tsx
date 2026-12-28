import type { Miss } from "@fluency-arcade/core/game/types";
import { useTranslations } from "next-intl";

import {
  LangSpan,
  wordBreakStyle,
  WordWithReading,
} from "@fluency-arcade/web-ui/components/LangSpan.tsx";

import game from "../duel/game.module.css";
import styles from "./dailyDone.module.css";

/** DAILY DONE's TO REVIEW (round 46, option B, R46Kit): each item missed as one plain row under a light rule, what was asked → the answer, and the player's answer struck out or TOO SLOW. */
export function DailyReview({ misses }: { misses: Miss[] }) {
  const t = useTranslations();

  return (
    <section aria-labelledby="daily-review-heading">
      <h2 id="daily-review-heading" className={styles.heading}>
        {t("toReview")}
      </h2>
      <ol className={styles.list}>
        {misses.map((miss, i) => (
          <MissRow key={i} miss={miss} />
        ))}
      </ol>
    </section>
  );
}

function MissRow({ miss }: { miss: Miss }) {
  const t = useTranslations();

  const { round } = miss;
  // A gap round's own prompt is the answer's sentence, so its translation is what was asked.
  const asked = round.gap ? round.translation : round.prompt;

  return (
    <li className={styles.row}>
      {asked && (
        <span
          className={styles.asked}
          lang={asked.lang}
          dir={asked.dir}
          style={wordBreakStyle(asked)}
        >
          <WordWithReading text={asked.text} reading={asked.reading} />
        </span>
      )}
      <span className={styles.arrow} aria-hidden="true">
        →
      </span>
      <LangSpan t={round.reveal} className={styles.answer} />
      <span className={styles.what}>
        {miss.reason === "timeout" ? (
          <span className={styles.slow}>{t("tooSlowShort")}</span>
        ) : (
          miss.given && (
            <>
              <span className={game.srOnly}>{t("youAnswered")}</span>
              <del
                className={styles.given}
                lang={round.answerLang.code}
                dir={round.answerLang.dir}
              >
                {miss.given}
              </del>
            </>
          )
        )}
      </span>
    </li>
  );
}
