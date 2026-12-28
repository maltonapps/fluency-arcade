import type { MissedSet } from "@fluency-arcade/core/features/study/missedLink";
import { type DuelState, missesOf } from "@fluency-arcade/core/game/duel";
import { useTranslations } from "next-intl";

import type { DailyLoad } from "@/features/daily/useDailyStatus";

import { Button } from "@fluency-arcade/web-ui/components/ui/Button.tsx";

import { StudyMissedLink } from "../study/StudyMissedLink";
import { DailyResult } from "./DailyResult";
import { DailyReview } from "./DailyReview";
import { DailyTile } from "./DailyTile";

import styles from "./dailyDone.module.css";

/**
 * A daily challenge's end, DAILY DONE (design canvas round 69, option A
 * with C's motion, boards Dd69Final*): on the white board, the title with
 * BACK at the right and STUDY MISSED after it, the scoreboard and the
 * streak card, then TO REVIEW (round 46), or a line saying all were right.
 * No answer strip and no Stik coach row.
 */
export function DailyDone({
  state,
  load,
  missed,
  onBack,
}: {
  state: DuelState;
  /** Undefined while the streak loads; its `status` is null offline. */
  load: DailyLoad | undefined;
  /** The words STUDY MISSED opens study mode on. */
  missed: MissedSet;
  onBack: () => void;
}) {
  const t = useTranslations();

  const misses = missesOf(state.rounds);

  return (
    <div className={styles.panel} role="status">
      <div className={styles.header}>
        <span className={styles.title}>{t("daily.done")}</span>
        <span className={styles.actions}>
          <Button
            variant="outlined"
            className={styles.back}
            aria-label={t("nav.backAria")}
            // eslint-disable-next-line jsx-a11y/no-autofocus -- focus moves to the next action at game over (docs/standards/ui-and-accessibility.md section 6).
            autoFocus
            onClick={onBack}
          >
            &lt; {t("nav.back")}
          </Button>
          <StudyMissedLink missed={missed} className={styles.studyMissed} />
        </span>
      </div>
      <DailyResult state={state} load={load} />
      {misses.length > 0 ? (
        <DailyReview misses={misses} />
      ) : (
        <p className={styles.perfect}>
          <DailyTile right className={styles.perfectTile} />
          {t("daily.allRight", { n: state.rounds.length })}
        </p>
      )}
    </div>
  );
}
