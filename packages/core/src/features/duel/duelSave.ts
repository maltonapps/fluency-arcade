import type { DuelState } from "../../game/duel.ts";
import { missedIds } from "../coach/gameOverTip.ts";

/**
 * What an app does around sending a signed-in account's solo duel to word
 * history (ADR 0008). `readFirst` is the items a finished duel missed: game
 * over's coach reads the account's misses of them before the duel is sent,
 * so its totals never include this duel (empty when there is nothing to
 * read). `offerBest` is whether a finished duel's score is sent as a
 * possible best: a new best, or any score while the account's best is
 * unknown (the server keeps the higher). A duel left before game over is
 * only sent, and so are a daily challenge and a training's set, which keep no
 * best score and end with no coach. A practice duel keeps no best score either.
 */
export function duelSave(
  state: Pick<
    DuelState,
    | "phase"
    | "score"
    | "beatsBest"
    | "best"
    | "rounds"
    | "dailyTotal"
    | "practice"
    | "training"
  >,
): { readFirst: string[]; offerBest: boolean } {
  if (
    state.phase !== "gameOver" ||
    state.dailyTotal != null ||
    state.training != null
  ) {
    return { readFirst: [], offerBest: false };
  }

  return {
    readFirst: missedIds(
      state.rounds.map((r) => ({
        itemId: r.round.itemId,
        right: r.reason === "correct",
      })),
    ),
    offerBest:
      !state.practice &&
      state.score > 0 &&
      (state.beatsBest || state.best == null),
  };
}
