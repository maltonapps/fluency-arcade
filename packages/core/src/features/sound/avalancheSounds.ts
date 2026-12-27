/**
 * Which sound effects Avalanche run plays (#940): a change in what the run
 * shows becomes the sounds for it, as `duelSounds` does for a duel. Pure, so
 * it is tested in Node.
 */
import { AVALANCHE, FUSE_SEGMENTS } from "../../config/game.ts";
import {
  type Avalanche,
  inDanger,
  streakOf,
} from "../../game/minigames/typing-race/avalanche.ts";
import type { RaceState } from "../../game/minigames/typing-race/race.ts";
import { gameOverSound } from "../duel/gameSave.ts";
import { duelSounds, type SoundView } from "./duelSounds.ts";
import {
  AVALANCHE_SOUND_NAMES,
  type SoundName,
  WORD_RIGHT_STEPS,
} from "./soundBank.ts";

/** Every sound a run can play (`avalancheSounds`), for an app that loads a game's sounds ahead. */
export const AVALANCHE_RUN_SOUNDS: readonly SoundName[] = [
  "count",
  "go",
  ...AVALANCHE_SOUND_NAMES,
  "win",
  "lose",
];

/** The slice of a run that its sounds follow. */
export interface AvalancheSoundView {
  phase: RaceState["phase"];
  count: number;
  /** Words counted so far. */
  finished: number;
  /** Words typed right in a row up to the last one counted; 0 after a wrong one. */
  streak: number;
  checkpoint: number;
  /** The rumble's beat, counted from GO, while the snow is close; null while it isn't. */
  rumble: number | null;
  caught: boolean;
  /** How the run ended, set only at game over: a NEW BEST! wins. */
  result: "win" | "lose" | null;
}

/** What the run's sounds follow, at `at` on its clock, given its chase then. */
export function avalancheSoundView(
  state: RaceState,
  chase: Avalanche,
  at: number,
): AvalancheSoundView {
  const { phase } = state;

  return {
    phase,
    count: state.count,
    finished: state.counted.length,
    streak: streakOf(state.counted),
    checkpoint: chase.checkpoint,
    rumble:
      phase === "playing" && inDanger(chase)
        ? Math.floor((at - state.startedAt) / AVALANCHE.rumbleEveryMs)
        : null,
    caught: chase.caughtAt != null,
    result: phase === "gameOver" ? gameOverSound(state) : null,
  };
}

/** The countdown and the end, as a duel's. */
const asDuel = (v: AvalancheSoundView): SoundView => ({
  phase: v.phase,
  count: v.count,
  fxKey: 0,
  outcome: null,
  fuseLit: FUSE_SEGMENTS,
  result: v.result,
});

/** A word's blip: a step higher for each word of the streak, back to the first after each streak. */
const wordRight = (streak: number): SoundName =>
  WORD_RIGHT_STEPS.at((streak - 1) % WORD_RIGHT_STEPS.length) ??
  WORD_RIGHT_STEPS[0];

/** Whether one of the last `fresh` words made a streak; several count at once when a keyboard hands over a whole phrase (#1375). */
const madeStreak = (streak: number, fresh: number): boolean =>
  streak >= AVALANCHE.streakEvery && streak % AVALANCHE.streakEvery < fresh;

/**
 * The sounds to play now that the run shows `next` instead of `prev`, each
 * once per event. A first view (`prev` null) plays nothing.
 */
export function avalancheSounds(
  prev: AvalancheSoundView | null,
  next: AvalancheSoundView,
): SoundName[] {
  if (!prev) {
    return [];
  }

  const sounds = duelSounds(asDuel(prev), asDuel(next));

  if (sounds.includes("go")) {
    sounds.push("whoosh");
  }

  // Words typed after the wave caught Stik are dropped, so the count can fall.
  if (next.finished > prev.finished) {
    if (next.streak === 0) {
      sounds.push("slip");
    } else {
      sounds.push(wordRight(next.streak));

      if (madeStreak(next.streak, next.finished - prev.finished)) {
        sounds.push("streak");
      }
    }
  }

  if (!next.caught && next.checkpoint > prev.checkpoint) {
    sounds.push("steeper");
  }

  if (next.rumble != null && next.rumble !== prev.rumble) {
    sounds.push("rumble");
  }

  if (next.caught && !prev.caught) {
    sounds.push("caught");
  }

  return sounds;
}
