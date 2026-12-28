import type { SavedGame } from "@fluency-arcade/core/features/duel/gameSave";
import type { MissedSet } from "@fluency-arcade/core/features/study/missedLink";
import { type DuelState, missesOf } from "@fluency-arcade/core/game/duel";
import type { PackShell } from "@fluency-arcade/core/packs/types";
import { useTranslations } from "next-intl";
import { type ReactNode, useRef } from "react";

import { Button } from "@fluency-arcade/web-ui/components/ui/Button.tsx";

import { StudyMissedLink } from "../study/StudyMissedLink";
import { NewBest } from "./NewBest";
import { NotSaved } from "./NotSaved";
import { ReviewList } from "./ReviewList";
import { useFocusAfterSave } from "./useFocusAfterSave";

import game from "./game.module.css";
import styles from "./gameOver.module.css";

/** What the panel shows of a game: a duel's, or a Wordbies run's as a duel's. */
type PanelGame = Pick<DuelState, "rounds" | "score" | "practice"> & SavedGame;

/** A duel's score, with its PRACTICE tag or NEW BEST. */
function DuelScore({ state }: { state: PanelGame }) {
  const t = useTranslations();

  return (
    <>
      {t("finalScore", { score: state.score })}
      {state.practice ? (
        <span className={styles.tag}>{t("practice.tag")}</span>
      ) : (
        <NewBest state={state} />
      )}
    </>
  );
}

/** The pack's game-over phrase under the score, if it has one. */
function GameOverPhrase({ pack }: { pack: PackShell }) {
  const target = pack.meta.target;

  return (
    pack.feedback.gameOver && (
      <span className={styles.phrase} lang={target.code} dir={target.dir}>
        {pack.feedback.gameOver}
      </span>
    )
  );
}

/**
 * A solo duel's game over, in the board's place (design canvas, review option
 * 1): the score and play again with STUDY MISSED under it, Stik's tip,
 * then every round lost as one list to review (or the game's own list,
 * `review`).
 */
export function GameOverPanel({
  state,
  pack,
  onStart,
  onRetrySave,
  coach,
  nudge,
  result,
  title,
  detail,
  review,
  missed,
}: {
  state: PanelGame;
  pack: PackShell;
  onStart: () => void;
  /** TRY AGAIN, when the game wasn't saved. */
  onRetrySave: () => void;
  /** Stik's coach row, between the result and the review list. */
  coach: ReactNode;
  /** The level check's TOO EASY? or TOUGH ONE? under the result (#769). */
  nudge?: ReactNode;
  /** A run's own result (Wordbies' score and wave, and NEW BEST), in place of the score. */
  result?: ReactNode;
  /** In place of GAME OVER: Avalanche run's TIME'S UP. */
  title?: string;
  /** Under the result, in place of the pack's game-over phrase: Avalanche run's words typed. */
  detail?: ReactNode;
  /** In place of the rounds lost: Wordbies' GOT THROUGH; false when it has none. */
  review?: ReactNode;
  /** The words STUDY MISSED opens study mode on (`missedStudyIds`), and the game. */
  missed: MissedSet;
}) {
  const t = useTranslations();

  const actionsRef = useRef<HTMLSpanElement>(null);
  const misses = missesOf(state.rounds);
  const list = review ?? (misses.length > 0 && <ReviewList misses={misses} />);

  useFocusAfterSave(state.save, actionsRef);

  return (
    <div className={styles.panel} role="status">
      <div className={styles.column}>
        <div className={`${styles.header} ${list ? "" : styles.alone}`}>
          <span className={styles.title}>{title ?? t("gameOver")}</span>
          <span className={styles.summary}>
            <span className={styles.score}>
              {result ?? <DuelScore state={state} />}
            </span>
            <NotSaved save={state.save} onRetry={onRetrySave} />
            {detail ?? <GameOverPhrase pack={pack} />}
          </span>
          <span ref={actionsRef} className={styles.action}>
            <Button
              variant="primary"
              className={`${game.goldButton} ${styles.start}`}
              // eslint-disable-next-line jsx-a11y/no-autofocus -- focus moves to the next action at game over (docs/standards/ui-and-accessibility.md section 6).
              autoFocus
              onClick={onStart}
            >
              {t("start")}
            </Button>
            <StudyMissedLink missed={missed} className={styles.studyMissed} />
          </span>
        </div>
        {nudge}
        {coach}
        {list}
      </div>
    </div>
  );
}
