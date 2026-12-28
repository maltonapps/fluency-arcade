import {
  avalancheSounds,
  type AvalancheSoundView,
  avalancheSoundView,
} from "@fluency-arcade/core/features/sound/avalancheSounds";
import type { Avalanche } from "@fluency-arcade/core/game/minigames/typing-race/avalanche";
import type { RaceState } from "@fluency-arcade/core/game/minigames/typing-race/race";
import { useEffect, useRef } from "react";

import { playSound } from "@fluency-arcade/web-ui/features/sound/sound.ts";

/**
 * Plays a run's sounds (#940): each change in what the run shows, at `at` on
 * its clock with its chase then, plays the sounds `avalancheSounds` picks for
 * it, once.
 */
export function useRaceSounds(state: RaceState, chase: Avalanche, at: number) {
  const prev = useRef<AvalancheSoundView | null>(null);
  const { phase, count, finished, streak, checkpoint, rumble, caught, result } =
    avalancheSoundView(state, chase, at);

  useEffect(() => {
    const view = {
      phase,
      count,
      finished,
      streak,
      checkpoint,
      rumble,
      caught,
      result,
    };

    for (const sound of avalancheSounds(prev.current, view)) {
      playSound(sound);
    }

    prev.current = view;
  }, [phase, count, finished, streak, checkpoint, rumble, caught, result]);
}
