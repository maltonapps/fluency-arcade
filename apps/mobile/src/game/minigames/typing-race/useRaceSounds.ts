import {
  AVALANCHE_RUN_SOUNDS,
  avalancheSounds,
  avalancheSoundView,
} from "@fluency-arcade/core/features/sound/avalancheSounds";
import type { Avalanche } from "@fluency-arcade/core/game/minigames/typing-race/avalanche";
import type { RaceState } from "@fluency-arcade/core/game/minigames/typing-race/race";

import { useDuelSounds } from "@/features/sound/useDuelSounds";

const SOUNDS = { pick: avalancheSounds, names: AVALANCHE_RUN_SOUNDS };

/**
 * An Avalanche run's sounds, as on the web (#940): each change in what the
 * run shows, at `at` on its clock with its chase then, plays the sounds
 * core's `avalancheSounds` picks for it, once.
 */
export function useRaceSounds(state: RaceState, chase: Avalanche, at: number) {
  useDuelSounds(avalancheSoundView(state, chase, at), SOUNDS);
}
