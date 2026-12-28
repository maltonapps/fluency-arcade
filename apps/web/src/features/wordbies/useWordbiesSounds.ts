import type { WordbiesState } from "@fluency-arcade/core/features/wordbies/wordbies";
import { wordbiesSounds } from "@fluency-arcade/core/features/wordbies/wordbiesSounds";
import { useEffect, useRef } from "react";

import { playSound } from "@fluency-arcade/web-ui/features/sound/sound.ts";

/** Plays a Wordbies run's sounds (ADR 0016): each change in what the run shows plays the sounds `wordbiesSounds` picks for it, once. */
export function useWordbiesSounds(state: WordbiesState) {
  const prev = useRef<WordbiesState | null>(null);

  useEffect(() => {
    for (const sound of wordbiesSounds(prev.current, state)) {
      playSound(sound);
    }

    prev.current = state;
  }, [state]);
}
