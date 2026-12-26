import {
  isUnsaved,
  type SavedGame,
  toldBest,
} from "@fluency-arcade/core/features/duel/gameSave";
import { missedStudyIds } from "@fluency-arcade/core/features/study/studySets";
import {
  clockText,
  raceScore,
  type RaceState,
} from "@fluency-arcade/core/game/minigames/typing-race/race";
import {
  raceMisses,
  raceRounds,
} from "@fluency-arcade/core/game/minigames/typing-race/raceRounds";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { useTranslations } from "next-intl";

import { GameOverCoach } from "@/features/coach/GameOverCoach";
import { GameOverPanel } from "@/features/duel/GameOverPanel";
import { NewBest } from "@/features/duel/NewBest";
import { LevelNudge } from "@/features/level-check/LevelNudge";

import { AvalancheStrip } from "./AvalancheScene";
import { RaceReview } from "./RaceReview";

import r from "./race.module.css";

/**
 * A run's game over (board Av61AOverCaught) on the shared panel: Stik in
 * the snow under GAME OVER, the WPM and accuracy with CAUGHT, how long the
 * run lasted (#923) and the words typed, START to play again, Stik's tip,
 * then the mistyped words to review.
 */
export function RaceGameOver({
  state,
  seconds,
  pack,
  signedIn,
  onStart,
  onRetrySave,
  onOpenSignIn,
}: {
  state: RaceState;
  /** Whole seconds the run lasted before the snow caught Stik. */
  seconds: number;
  pack: LanguagePack;
  signedIn: boolean;
  onStart: () => void;
  /** TRY AGAIN, when the run wasn't saved. */
  onRetrySave: () => void;
  onOpenSignIn: () => void;
}) {
  const t = useTranslations();

  const { wpm, accuracy, finished } = raceScore(state);
  const misses = raceMisses(state);
  const rounds = raceRounds(state);

  return (
    <>
      <AvalancheStrip />
      <GameOverPanel
        // The run's own review list stands in for the rounds lost.
        state={{
          rounds: [],
          score: wpm,
          practice: false,
          beatsBest: state.beatsBest,
          newBest: state.newBest,
          save: state.save,
        }}
        pack={pack}
        onStart={onStart}
        onRetrySave={onRetrySave}
        title={t("gameOver")}
        result={<RaceResult wpm={wpm} accuracy={accuracy} state={state} />}
        detail={
          <RaceWords seconds={seconds} finished={finished} state={state} />
        }
        nudge={
          <LevelNudge
            game="typing-race"
            rounds={rounds.length}
            right={rounds.filter((r) => r.right).length}
          />
        }
        coach={
          !isUnsaved(state) && (
            <GameOverCoach
              game={{
                minigame: "typing-race",
                startedAt: state.startedAt,
                rounds,
                newBest: toldBest(state),
                dailyDone: null,
              }}
              pack={pack}
              signedIn={signedIn}
              daily={null}
              onOpenSignIn={onOpenSignIn}
            />
          )
        }
        review={misses.length > 0 && <RaceReview misses={misses} pack={pack} />}
        missed={{
          itemIds: missedStudyIds(
            pack,
            misses.map((m) => m.piece.itemId),
          ),
          from: "typing-race",
        }}
      />
    </>
  );
}

/** Under the result: how long the run lasted, the words typed, and the account's best unless this run beat it. */
function RaceWords({
  seconds,
  finished,
  state,
}: {
  seconds: number;
  finished: number;
  state: Pick<RaceState, "best" | "newBest">;
}) {
  const t = useTranslations();

  return (
    <span className={r.overWords}>
      {t("race.lasted", { time: clockText(seconds) })}
      {" · "}
      {finished === 1 ? t("race.oneWord") : t("race.words", { n: finished })}
      {state.best != null &&
        !state.newBest &&
        ` · ${t("race.best", { n: state.best })}`}
    </span>
  );
}

/** The run's WPM and accuracy, CAUGHT, and NEW BEST. */
function RaceResult({
  wpm,
  accuracy,
  state,
}: {
  wpm: number;
  accuracy: number;
  state: SavedGame;
}) {
  const t = useTranslations();

  return (
    <>
      {t("race.result", { wpm, accuracy })}
      <span className={r.verdict}>{t("race.caught")}</span>
      <NewBest state={state} />
    </>
  );
}
