import {
  samplePenRound,
  startRedPenDraw,
} from "@fluency-arcade/core/features/red-pen/redPenRounds";
import {
  initialRedPen,
  redPenReducer,
} from "@fluency-arcade/core/features/red-pen/redPenRun";
import { dealtFuse } from "@fluency-arcade/core/game/duel";
import type { ArcadeBook, Difficulty } from "@fluency-arcade/core/game/types";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { useEffect, useReducer, useRef } from "react";

import { useSoloDuelSounds } from "@/features/sound/useSoloDuelSounds";
import { useRoundClock } from "@/game/useRoundClock";

/**
 * A Red pen run's controller, the web's (`useRedPen`) on this device: wires
 * core's pure reducer to a solo duel's clock and sounds and the run's draw.
 * Each run, play again included, deals a fresh draw. `arcade` is what it
 * deals from (#1247); `best` the account's best in this pack, null until it
 * is read, or when that read failed.
 */
export function useRedPen(
  pack: LanguagePack,
  difficulty: Difficulty,
  arcade: ArcadeBook,
  best: number | null,
) {
  const [state, dispatch] = useReducer(redPenReducer, undefined, () =>
    initialRedPen(samplePenRound(pack, difficulty), best),
  );
  const drawRef = useRef<ReturnType<typeof startRedPenDraw> | null>(null);
  const { phase } = state;

  // The account's best, once read: the reducer marks a new best against it.
  useEffect(() => {
    dispatch({ type: "loadBest", best });
  }, [best]);

  // GO: a fresh draw, and the first sentence.
  const begin = () => {
    const draw = startRedPenDraw(pack, difficulty, arcade);

    drawRef.current = draw;
    dispatch({ type: "start", round: draw.next(), at: performance.now() });
  };

  const advance = () => {
    const round = drawRef.current?.next();

    if (round) {
      dispatch({ type: "next", round, at: performance.now() });
    }
  };

  const fuseLit = useRoundClock({ state, dispatch, begin, advance });

  useSoloDuelSounds(state, fuseLit);

  // Until the first sentence the run shows the sample at the ready screen's
  // difficulty, and the time its first round will have.
  const waiting = phase === "idle" || phase === "countdown";
  const sample = waiting ? samplePenRound(pack, difficulty) : null;

  return {
    state: sample
      ? {
          ...state,
          round: sample,
          fuseMs: dealtFuse(state.minigame, 1, sample),
        }
      : state,
    fuseLit,
    /** START on the ready screen, or play again after game over. */
    start: () => dispatch({ type: "countdown" }),
    /** BACK to the ready screen (#1175); the screen sends the run first, as leaving does. */
    ready: () => dispatch({ type: "ready" }),
    tap: (index: number) =>
      dispatch({ type: "tap", index, at: performance.now() }),
    allGood: () => dispatch({ type: "allGood", at: performance.now() }),
    fix: (option: string) =>
      dispatch({ type: "fix", option, at: performance.now() }),
    /** Takes each step of the run's save (`useSaveGame`). */
    onSaveStep: dispatch,
  };
}
