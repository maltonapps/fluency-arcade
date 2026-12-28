import { reviewAsked } from "@fluency-arcade/core/game/duel";
import type { Miss, Round } from "@fluency-arcade/core/game/types";
import { useTranslations } from "next-intl";

import {
  LangSpan,
  wordBreakStyle,
  WordWithReading,
} from "@fluency-arcade/web-ui/components/LangSpan.tsx";

import {
  ClockIcon,
  CrossIcon,
  TickIcon,
} from "../../components/icons/MarkIcons";

import game from "./game.module.css";
import styles from "./gameOver.module.css";

/** The rounds lost, each as what was asked, the accepted answer and what the player did. */
export function ReviewList({ misses }: { misses: Miss[] }) {
  const t = useTranslations();

  return (
    <section className={styles.review} aria-labelledby="review-heading">
      <h2 id="review-heading" className={styles.heading}>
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
  const { round } = miss;
  const asked = reviewAsked(round);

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
      <span className={`${styles.line} ${styles.answer}`}>
        <TickIcon className={styles.icon} />
        <Answer round={round} />
      </span>
      <MissLine miss={miss} />
    </li>
  );
}

/** Under the accepted answer: what the player answered, struck (round 68), or TOO SLOW. */
export function MissLine({ miss }: { miss: Miss }) {
  const t = useTranslations();

  const { round } = miss;

  if (miss.reason === "timeout") {
    return (
      <span className={`${styles.line} ${styles.slow}`}>
        <ClockIcon className={styles.icon} />
        {t("tooSlowShort")}
      </span>
    );
  }

  return (
    miss.given && (
      <span className={`${styles.line} ${styles.given}`}>
        <CrossIcon className={styles.icon} />
        <span className={game.srOnly}>{t("youAnswered")}</span>
        <s
          className={styles.givenAnswer}
          lang={round.answerLang.code}
          dir={round.answerLang.dir}
        >
          {miss.given}
        </s>
      </span>
    )
  );
}

/** The accepted answer; a gap round's is its whole sentence with the missing piece marked. */
function Answer({ round }: { round: Round }) {
  if (!round.gap) {
    return <LangSpan t={round.reveal} />;
  }

  return (
    <span
      lang={round.prompt.lang}
      dir={round.prompt.dir}
      style={wordBreakStyle(round.prompt)}
    >
      {round.gap.before}
      <LangSpan t={round.reveal} className={styles.piece} />
      {round.gap.after}
    </span>
  );
}
