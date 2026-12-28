import { RED_PEN_ID } from "@fluency-arcade/core/config/game";
import { isUnsaved } from "@fluency-arcade/core/features/duel/gameSave";
import {
  ALL_GOOD,
  correctedParts,
} from "@fluency-arcade/core/features/red-pen/redPenRounds";
import type { RedPenState } from "@fluency-arcade/core/features/red-pen/redPenRun";
import { missedStudyIds } from "@fluency-arcade/core/features/study/studySets";
import { missesOf, padScore } from "@fluency-arcade/core/game/duel";
import type { Miss, Round } from "@fluency-arcade/core/game/types";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { useTranslations } from "next-intl";
import { useId } from "react";

import {
  LangSpan,
  wordBreakStyle,
} from "@fluency-arcade/web-ui/components/LangSpan.tsx";

import { CrossIcon, TickIcon } from "../../components/icons/MarkIcons";
import { GameOverCoach } from "../coach/GameOverCoach";
import { duelCoachGame } from "../duel/duelCoachGame";
import { GameOverPanel } from "../duel/GameOverPanel";
import { NewBest } from "../duel/NewBest";
import { MissLine } from "../duel/ReviewList";
import { LevelNudge } from "../level-check/LevelNudge";

import game from "../duel/game.module.css";
import o from "../duel/gameOver.module.css";

/** The right sentence, its corrected word marked as a gap sentence's missing piece is (#1326); a sentence that was all good stays plain. */
function RightSentence({ round }: { round: Round }) {
  const parts = correctedParts(round);

  if (!parts) {
    return <LangSpan t={round.reveal} />;
  }

  return (
    <span
      lang={round.reveal.lang}
      dir={round.reveal.dir}
      style={wordBreakStyle(round.reveal)}
    >
      {parts.before}
      <span className={o.piece}>{parts.corrected}</span>
      {parts.after}
    </span>
  );
}

/** A missed round: its meaning, the right sentence, and what the player did (the tile tapped or ALL GOOD struck, or TOO SLOW). */
function MissedSentence({ miss }: { miss: Miss }) {
  const t = useTranslations();
  const { round } = miss;

  return (
    <li className={o.row}>
      {round.translation && (
        <LangSpan t={round.translation} className={o.asked} />
      )}
      <span className={`${o.line} ${o.answer}`}>
        <TickIcon className={o.icon} />
        <RightSentence round={round} />
      </span>
      {miss.given === ALL_GOOD ? (
        <span className={`${o.line} ${o.given}`}>
          <CrossIcon className={o.icon} />
          <span className={game.srOnly}>{t("youAnswered")}</span>
          <s className={o.givenAnswer}>{t("redPen.allGood")}</s>
        </span>
      ) : (
        <MissLine miss={miss} />
      )}
    </li>
  );
}

/** TO REVIEW: every missed round of the run. */
function Review({ misses }: { misses: Miss[] }) {
  const t = useTranslations();
  const headingId = useId();

  return (
    <section className={o.review} aria-labelledby={headingId}>
      <h2 id={headingId} className={o.heading}>
        {t("toReview")}
      </h2>
      <ol className={o.list}>
        {/* Index keys: the list is fixed at game over. */}
        {misses.map((miss, i) => (
          <MissedSentence key={i} miss={miss} />
        ))}
      </ol>
    </section>
  );
}

/**
 * A Red pen run's game over (#1308): the shipped solo game over with the
 * score and the stage reached, STUDY MISSED on the items the missed
 * sentences test, Stik's coach row and TO REVIEW.
 */
export function RedPenGameOver({
  state,
  pack,
  signedIn,
  onStart,
  onRetrySave,
  onOpenSignIn,
}: {
  state: RedPenState;
  pack: LanguagePack;
  signedIn: boolean;
  onStart: () => void;
  /** TRY AGAIN, when the run wasn't saved. */
  onRetrySave: () => void;
  /** Opens the sign-in dialog for a guest's coach tip. */
  onOpenSignIn: () => void;
}) {
  const t = useTranslations();
  const misses = missesOf(state.rounds);

  return (
    <GameOverPanel
      state={state}
      pack={pack}
      onStart={onStart}
      onRetrySave={onRetrySave}
      missed={{
        itemIds: missedStudyIds(
          pack,
          misses.map((m) => m.round.itemId),
        ),
        from: RED_PEN_ID,
      }}
      result={
        <>
          {t("redPen.result", {
            score: padScore(state.score),
            stage: state.stage,
          })}
          <NewBest state={state} />
        </>
      }
      nudge={
        <LevelNudge
          game={RED_PEN_ID}
          rounds={state.rounds.length}
          right={state.rounds.length - misses.length}
        />
      }
      coach={
        !isUnsaved(state) && (
          <GameOverCoach
            game={duelCoachGame(state)}
            pack={pack}
            signedIn={signedIn}
            daily={null}
            onOpenSignIn={onOpenSignIn}
          />
        )
      }
      review={misses.length > 0 && <Review misses={misses} />}
    />
  );
}
