import { duelSave } from "@fluency-arcade/core/features/duel/duelSave";
import type { DuelState } from "@fluency-arcade/core/game/duel";

/**
 * What the app saves of an arcade run that plays by the duel's rules but
 * isn't a minigame (Red pen, Road signs): `record`, the run as word history
 * keeps it, its score as a possible best, and the misses its game over's
 * coach reads first.
 */
export const runSave = <R>(state: DuelState, record: R) => ({
  ...duelSave(state),
  startedAt: state.startedAt,
  score: state.score,
  record,
});
