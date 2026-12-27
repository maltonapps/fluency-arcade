/**
 * A Wordbies run as word history keeps it, and its GOT THROUGH and KNOCKED
 * OUT lists. Plain functions, the same in every app; relative imports keep
 * it loadable by `node --test`.
 */
import { WORDBIES_ID } from "../../config/game.ts";
import type { Direction, Miss, PlayedRound } from "../../game/types.ts";
import { duelRecordOf } from "../duel/duelRecord.ts";
import type { WordbiesState } from "./wordbies.ts";

/** An account's Wordbies best in a pack, from its best scores there; 0 before its first run. */
export const wordbiesBest = (
  bests: Readonly<Record<string, number>>,
): number => (Object.hasOwn(bests, WORDBIES_ID) ? bests[WORDBIES_ID] : 0);

/**
 * A finished or abandoned run as word history keeps it (ADR 0008): a solo
 * Word Strike duel in the run's direction, so its missed items are Word
 * Strike's, answered as the run's ANSWER BY. Its score is the run's own best score, so the duel keeps none.
 * Wordbies still walking aren't in it.
 */
export function wordbiesRecord(
  id: string,
  packId: string,
  direction: Direction,
  state: WordbiesState,
  endedAt: number,
) {
  return duelRecordOf(
    id,
    {
      packId,
      minigameId: "word-strike",
      direction,
      answerBy: state.mode.answerBy,
    },
    {
      score: 0,
      stage: state.wave,
      startedAt: state.startedAt,
      rounds: state.rounds,
    },
    endedAt,
  );
}

/** The words that reached Stik or were picked wrong, each costing a heart, in the order they did: game over's GOT THROUGH. */
export const gotThrough = (state: WordbiesState): Miss[] =>
  state.rounds.filter((r): r is Miss => r.reason !== "correct");

/** The words the player knocked out, in the order they did: game over's KNOCKED OUT. */
export const knockedOut = (state: WordbiesState): PlayedRound[] =>
  state.rounds.filter((r) => r.reason === "correct");

/**
 * Whether a run's score is sent as a possible best (ADR 0008): a finished
 * run's new best, or any score while the account's best is unknown (the
 * server keeps the higher). A run left before game over offers none.
 */
export const wordbiesOffersBest = (
  state: Pick<WordbiesState, "phase" | "score" | "beatsBest" | "best">,
): boolean =>
  state.phase === "gameOver" &&
  state.score > 0 &&
  (state.beatsBest || state.best == null);
