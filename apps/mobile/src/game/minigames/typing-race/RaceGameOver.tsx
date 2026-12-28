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
import { useTranslations } from "use-intl";

import { GameOverPanel } from "@/features/duel/GameOverPanel";
import { LevelNudge } from "@/features/level-check/LevelNudge";

import { AvalancheStrip } from "./AvalancheScene";
import { RaceReview } from "./RaceReview";

/**
 * A run's game over (board Av61AOverCaught) on the shared panel: Stik in
 * the snow over GAME OVER, the WPM and accuracy with CAUGHT, how long the
 * run lasted (#923), the words typed and the account's best unless this run
 * beat it, START to play again, the level check's nudge, Stik's tip, then
 * the mistyped words to review.
 */
export function RaceGameOver({
  state,
  seconds,
  pack,
  onStart,
  onRetrySave,
}: {
  state: RaceState;
  /** Whole seconds the run lasted before the snow caught Stik. */
  seconds: number;
  pack: LanguagePack;
  onStart: () => void;
  /** TRY AGAIN, when the run wasn't saved. */
  onRetrySave: () => void;
}) {
  const t = useTranslations();
  const { wpm, accuracy, finished } = raceScore(state);
  const misses = raceMisses(state);
  const rounds = raceRounds(state);
  const words =
    finished === 1 ? t("race.oneWord") : t("race.words", { n: finished });
  const best =
    state.best != null && !state.newBest
      ? ` · ${t("race.best", { n: state.best })}`
      : "";

  return (
    <>
      <AvalancheStrip />
      <GameOverPanel
        // The run's own review list stands in for the rounds lost.
        state={{
          minigame: "typing-race",
          startedAt: state.startedAt,
          rounds: [],
          score: wpm,
          practice: false,
          beatsBest: state.beatsBest,
          newBest: state.newBest,
          save: state.save,
        }}
        from="typing-race"
        pack={pack}
        onStart={onStart}
        onRetrySave={onRetrySave}
        result={t("race.result", { wpm, accuracy })}
        verdict={t("race.caught")}
        detail={`${t("race.lasted", { time: clockText(seconds) })} · ${words}${best}`}
        nudge={
          <LevelNudge
            game="typing-race"
            rounds={rounds.length}
            right={rounds.filter((r) => r.right).length}
          />
        }
        review={{
          list: misses.length > 0 && <RaceReview misses={misses} pack={pack} />,
          itemIds: missedStudyIds(
            pack,
            misses.map((m) => m.piece.itemId),
          ),
          rounds,
        }}
      />
    </>
  );
}
