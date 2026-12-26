import { missedIds } from "../../../features/coach/gameOverTip.ts";
import { raceScore, type RaceState } from "./race.ts";
import { raceRounds } from "./raceRounds.ts";

/**
 * What an app does around sending a signed-in account's Typing race run to
 * word history (ADR 0008), as `duelSave` does for a duel. `readFirst` is the
 * items a finished run mistyped: game over's coach reads the account's misses
 * of them before the run is sent, so its totals never include this run.
 * `offerBest` is whether a finished run's WPM is sent as a possible best: a
 * new best, or any WPM while the account's best is unknown (the server keeps
 * the higher). `hasRounds` is whether it is sent to word history: only with a
 * whole word or sentence finished, so a run caught in its first sentence
 * offers its best alone (#1383). A run left before the snow catches Stik
 * offers no best and has nothing read first.
 */
export function raceSave(state: RaceState): {
  readFirst: string[];
  offerBest: boolean;
  hasRounds: boolean;
} {
  const rounds = raceRounds(state);
  const hasRounds = rounds.length > 0;

  if (state.phase !== "gameOver") {
    return { readFirst: [], offerBest: false, hasRounds };
  }

  return {
    readFirst: missedIds(rounds),
    offerBest:
      raceScore(state).wpm > 0 && (state.beatsBest || state.best == null),
    hasRounds,
  };
}
