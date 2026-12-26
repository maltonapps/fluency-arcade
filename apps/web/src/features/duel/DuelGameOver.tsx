import { isUnsaved } from "@fluency-arcade/core/features/duel/gameSave";
import { missedStudyIds } from "@fluency-arcade/core/features/study/studySets";
import { type DuelState, missesOf } from "@fluency-arcade/core/game/duel";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import type { ReactNode } from "react";

import type { DailyLoad } from "@/features/daily/useDailyStatus";

import { GameOverCoach } from "../coach/GameOverCoach";
import { DailyDone } from "../daily/DailyDone";
import { LevelNudge } from "../level-check/LevelNudge";
import { duelCoachGame } from "./duelCoachGame";
import { GameOverPanel } from "./GameOverPanel";

/** A solo duel's game over: the panel with the level check's nudge and Stik's coach row, or a daily challenge's DAILY DONE. */
export function DuelGameOver({
  state,
  pack,
  signedIn,
  daily,
  dailyLoad,
  onStart,
  onRetrySave,
  onMenu,
  onOpenSignIn,
  result,
  review,
}: {
  state: DuelState;
  pack: LanguagePack;
  signedIn: boolean;
  /** Whether this duel is the daily challenge. */
  daily: boolean;
  dailyLoad: DailyLoad | undefined;
  onStart: () => void;
  onRetrySave: () => void;
  onMenu: () => void;
  onOpenSignIn?: () => void;
  /** An arcade game's own result, in place of the score. */
  result?: ReactNode;
  /** An arcade game's own list in place of the rounds lost (`Minigame.arcade.review`). */
  review?: ReactNode;
}) {
  const missedIds = missedStudyIds(
    pack,
    missesOf(state.rounds).map((m) => m.round.itemId),
  );

  // A daily challenge always ends on DAILY DONE, drawn without Stik's row (round 46, R46BDesk).
  if (daily) {
    return (
      <DailyDone
        state={state}
        load={dailyLoad}
        missed={{ itemIds: missedIds, from: "daily" }}
        onBack={onMenu}
      />
    );
  }

  return (
    <GameOverPanel
      state={state}
      pack={pack}
      onStart={onStart}
      onRetrySave={onRetrySave}
      result={result}
      review={review}
      // Ticket office's numbers aren't pack words: its runs have none to study.
      missed={{ itemIds: missedIds, from: state.minigame }}
      nudge={
        // A practice duel deals only missed items, at no difficulty.
        !state.practice && (
          <LevelNudge
            // The solo duels on the ARCADE page, Dance-off and Ticket office, have a difficulty of their own.
            game={
              state.minigame === "listening" || state.minigame === "numbers"
                ? state.minigame
                : null
            }
            rounds={state.rounds.length}
            right={state.rounds.length - missesOf(state.rounds).length}
          />
        )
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
