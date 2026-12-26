import { ROAD_SIGNS_ID } from "@fluency-arcade/core/config/game";
import { isUnsaved } from "@fluency-arcade/core/features/duel/gameSave";
import type { RoadSignsState } from "@fluency-arcade/core/features/road-signs/roadSigns";
import { missedStudyIds } from "@fluency-arcade/core/features/study/studySets";
import { missesOf, padScore } from "@fluency-arcade/core/game/duel";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { useFormatter, useTranslations } from "next-intl";

import { GameOverCoach } from "../coach/GameOverCoach";
import { duelCoachGame } from "../duel/duelCoachGame";
import { GameOverPanel } from "../duel/GameOverPanel";
import { NewBest } from "../duel/NewBest";
import { LevelNudge } from "../level-check/LevelNudge";

import r from "./roadSigns.module.css";

/**
 * A Road signs run's game over (#1318): the shipped solo game over with
 * the score and the stage reached, FASTEST SIGN (the shortest sign time of
 * a sign read right, left out with none), STUDY MISSED on the missed
 * words, Stik's coach row, and TO REVIEW: each missed word with its
 * meaning and what was picked, struck, or TOO SLOW.
 */
export function RoadGameOver({
  state,
  pack,
  signedIn,
  onStart,
  onRetrySave,
  onOpenSignIn,
}: {
  state: RoadSignsState;
  pack: LanguagePack;
  signedIn: boolean;
  onStart: () => void;
  /** TRY AGAIN, when the run wasn't saved. */
  onRetrySave: () => void;
  /** Opens the sign-in dialog for a guest's coach tip. */
  onOpenSignIn: () => void;
}) {
  const t = useTranslations();
  const format = useFormatter();
  const misses = missesOf(state.rounds);
  const { fastestMs } = state;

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
        from: ROAD_SIGNS_ID,
      }}
      result={
        <>
          {t("roadSigns.result", {
            score: padScore(state.score),
            stage: state.stage,
          })}
          <NewBest state={state} />
        </>
      }
      detail={
        fastestMs == null ? undefined : (
          <span className={r.fastest}>
            {t("roadSigns.fastest", {
              seconds: format.number(fastestMs / 1000, {
                maximumFractionDigits: 2,
              }),
            })}
          </span>
        )
      }
      nudge={
        <LevelNudge
          game={ROAD_SIGNS_ID}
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
    />
  );
}
