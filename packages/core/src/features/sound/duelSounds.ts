/**
 * Which sound effects a duel plays (ADR 0016): a change in what the duel
 * shows becomes the sounds for it. Pure, so the duel's rules and timing stay
 * in the reducer and controllers and this can be tested in Node.
 */
import { FUSE_TICK_FROM } from "../../config/game.ts";
import type { DuelState } from "../../game/duel.ts";
import type { Outcome, Phase } from "../../game/types.ts";
import { gameOverSound, type SavedGame } from "../duel/gameSave.ts";
import type { SoundName } from "./soundBank.ts";

/** The slice of a duel that sounds follow. */
export interface SoundView {
  phase: Phase;
  count: number;
  fxKey: number;
  outcome: Outcome | null;
  fuseLit: number;
  /**
   * How the duel ended, set only at game over: a NEW BEST! wins, and a
   * daily challenge always reaches
   * DAILY DONE. Null while the duel is on, and while a new best is being saved.
   */
  result: "win" | "lose" | "dailyDone" | null;
}

/**
 * How a solo duel ended, for its last sound: a daily challenge or a set of a
 * training is always DAILY DONE, otherwise a NEW BEST! wins. A guest or practice duel never has
 * a new best, so it ends on lose.
 */
export function soloResult(
  state: Pick<DuelState, "phase" | "dailyTotal" | "training"> & SavedGame,
): SoundView["result"] {
  if (state.phase !== "gameOver") {
    return null;
  }

  if (state.dailyTotal != null || state.training != null) {
    return "dailyDone";
  }

  return gameOverSound(state);
}

/** The sound for an outcome as the band shows it: STAGE over COMEBACK over CORRECT. */
function outcomeSound(outcome: Outcome): SoundName {
  switch (outcome.reason) {
    case "correct":
      return outcome.stageCleared
        ? "stageClear"
        : outcome.comeback
          ? "comeback"
          : "right";
    case "wrong":
    case "timeout":
      return "heartBreak";
  }
}

/**
 * The sounds to play now that the duel shows `next` instead of `prev`, each
 * once per event. A first view (`prev` null) plays nothing, so opening a
 * screen mid-duel is silent.
 */
export function duelSounds(
  prev: SoundView | null,
  next: SoundView,
): SoundName[] {
  if (!prev) {
    return [];
  }

  const sounds: SoundName[] = [];

  if (
    next.phase === "countdown" &&
    (prev.phase !== "countdown" || prev.count !== next.count)
  ) {
    sounds.push(next.count > 0 ? "count" : "go");
  }

  // A Matching pairs pair has its outcome while the board plays on.
  if (next.outcome && next.fxKey !== prev.fxKey) {
    sounds.push(outcomeSound(next.outcome));
  }

  // A refill for the next round goes up, so it never ticks.
  if (
    next.phase === "playing" &&
    next.fuseLit < prev.fuseLit &&
    next.fuseLit >= 1 &&
    next.fuseLit <= FUSE_TICK_FROM
  ) {
    sounds.push("tick");
  }

  if (next.result && next.result !== prev.result) {
    sounds.push(next.result);
  }

  return sounds;
}
