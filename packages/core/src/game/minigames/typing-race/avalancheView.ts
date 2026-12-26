/**
 * What Avalanche run's scene shows at a moment, shared by the web and the
 * mobile app (#1187). Plain arithmetic, so it runs on Hermes too.
 */
import { AVALANCHE } from "../../../config/game.ts";
import type { Difficulty } from "../../types.ts";
import {
  inDanger,
  leadPips,
  runChase,
  sledPose,
  streakOf,
} from "./avalanche.ts";
import type { RaceState } from "./race.ts";

/** STEEPER! shows this long from a checkpoint. */
const BAND_MS = 1_500;

/** A word's +1 over Stik, and the lead meter's red flash for a wrong one, show this long. */
const WORD_MS = 700;

/** A streak's chip shows this long from the word that made it. */
const STREAK_MS = 1_500;

/** GO's snow puff behind the sledge shows this long. */
const PUFF_MS = 600;

/**
 * The streak the chip shows (5, 10…) while it is up, from the word that made
 * it; 0 when it isn't.
 */
function streakChip(counted: RaceState["counted"], at: number): number {
  const streak = streakOf(counted);
  const shown = streak - (streak % AVALANCHE.streakEvery);
  const madeIt = counted.at(counted.length - 1 - (streak - shown));

  return shown > 0 && madeIt && at - madeIt.endedAt < STREAK_MS ? shown : 0;
}

/**
 * Avalanche run's chase as the scene and the HUD show it, from the run and
 * Typing race's clock (`now`, its last tick): the gap, whether the snow
 * caught Stik, his pose, and whether STEEPER! or CAUGHT! is up. In a run it moves on every
 * tick; before GO the chase hasn't started, and at game over it is the run's
 * end.
 */
export function avalancheView(
  state: RaceState,
  difficulty: Difficulty,
  now: number,
) {
  const { phase, startedAt, counted } = state;
  const at =
    phase === "playing"
      ? now
      : phase === "gameOver"
        ? (state.stoppedAt ?? startedAt)
        : startedAt;
  const chase = runChase(state, difficulty, at);
  const sinceCheckpoint =
    at - startedAt - chase.checkpoint * AVALANCHE.checkpointEveryMs;
  const steeper =
    phase === "playing" && chase.checkpoint > 0 && sinceCheckpoint < BAND_MS
      ? chase.checkpoint
      : 0;
  // Stik still riding: neither before GO nor caught.
  const riding = phase === "playing" && chase.caughtAt == null;
  const last = counted.at(-1);

  return {
    chase,
    pose: phase === "playing" ? sledPose(state, chase.caughtAt, at) : "ride",
    /** The checkpoint STEEPER! is showing for; 0 when it isn't. */
    steeper,
    /** CAUGHT! over the scene while Stik tumbles, before game over. */
    popped: phase === "playing" && chase.caughtAt != null,
    /** The lead meter's lit pips. */
    pips: leadPips(chase),
    /** The snow close behind: the meter blinks red and the scene shakes. */
    danger: riding && inDanger(chase),
    /** The word just counted, keyed by its count so each one pops anew; null once it has shown. */
    word:
      riding && last && at - last.endedAt < WORD_MS
        ? { key: counted.length, right: last.right }
        : null,
    /** The ×5 STREAK chip's count; 0 when it isn't up. */
    streak: riding ? streakChip(counted, at) : 0,
    /** GO's snow puff behind the sledge. */
    puff: riding && at - startedAt < PUFF_MS,
  };
}
