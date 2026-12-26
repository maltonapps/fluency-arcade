import { toldBest } from "@fluency-arcade/core/features/duel/gameSave";
import { type DuelState, isDailyDone } from "@fluency-arcade/core/game/duel";

import type { CoachGame } from "@/features/coach/GameOverCoach";

/** A solo duel as Stik's game over tip reads it. */
export const duelCoachGame = (state: DuelState): CoachGame => ({
  minigame: state.minigame,
  startedAt: state.startedAt,
  rounds: state.rounds.map((r) => ({
    itemId: r.round.itemId,
    right: r.reason === "correct",
  })),
  newBest: toldBest(state),
  dailyDone: isDailyDone(state) ? (state.dailyTotal ?? 0) : null,
});
