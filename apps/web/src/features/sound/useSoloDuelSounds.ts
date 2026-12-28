import {
  type ArcadeSoundView,
  arcadeSoundView,
  type DuelSoundPicker,
} from "@fluency-arcade/core/features/sound/arcadeDuelSounds";
import { duelSounds } from "@fluency-arcade/core/features/sound/duelSounds";
import type { DuelState } from "@fluency-arcade/core/game/duel";
import { useEffect, useRef } from "react";

import { playSound } from "@fluency-arcade/web-ui/features/sound/sound.ts";

/**
 * Plays a solo duel's sound effects (ADR 0016): each change in what the duel
 * shows plays the sounds `pick` chooses for it, once. A side effect at the
 * screen, so the reducer and the controllers' timing stay as they are.
 */
export function useSoloDuelSounds(
  state: DuelState,
  fuseLit: number,
  pick: DuelSoundPicker = duelSounds,
) {
  const prev = useRef<ArcadeSoundView | null>(null);
  const view = arcadeSoundView(state, fuseLit);
  const { phase, count, fxKey, outcome, result, combo, comboLost } = view;

  useEffect(() => {
    const next = {
      phase,
      count,
      fxKey,
      outcome,
      fuseLit,
      result,
      combo,
      comboLost,
    };

    for (const sound of pick(prev.current, next)) {
      playSound(sound);
    }

    prev.current = next;
  }, [phase, count, fxKey, outcome, fuseLit, result, combo, comboLost, pick]);
}
