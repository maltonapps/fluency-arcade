import { RED_PEN_ID } from "@fluency-arcade/core/config/game";
import { redPenRecord } from "@fluency-arcade/core/features/red-pen/redPenRecord";
import {
  samplePenRound,
  startRedPenDraw,
} from "@fluency-arcade/core/features/red-pen/redPenRounds";
import {
  initialRedPen,
  redPenReducer,
} from "@fluency-arcade/core/features/red-pen/redPenRun";
import { dealtFuse } from "@fluency-arcade/core/game/duel";
import type {
  ArcadeBook,
  Difficulty,
  Round,
} from "@fluency-arcade/core/game/types";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useEffectEvent, useReducer, useRef } from "react";

import { newDuelId } from "@/features/duel/history";
import { useGameSave } from "@/features/duel/useGameSave";
import { WORDBOOK_KEY } from "@/features/wordbook/wordbookQuery";
import { WORD_STATS_KEY } from "@/features/wordbook/wordStats";
import { useRoundClock } from "@/game/useRoundClock";

/**
 * A Red pen run's controller (#1308): wires the pure reducer to a solo
 * duel's clock (the countdown, the fuse, the hold after each outcome), the
 * run's draw, the best score and word history (accounts only). Each run,
 * play again included, deals a fresh draw.
 */
export function useRedPen(
  pack: LanguagePack,
  difficulty: Difficulty,
  /** What the run deals from at GO (#1247). */
  arcade: ArcadeBook,
  /** The account's best in this pack, as the page read it; null for a guest. */
  best: number | null,
) {
  const [state, dispatch] = useReducer(redPenReducer, undefined, () =>
    initialRedPen(samplePenRound(pack, difficulty), best),
  );
  const { save, retry } = useGameSave(dispatch);
  const stateRef = useRef(state);
  const drawRef = useRef<{ next: () => Round } | null>(null);
  const runIdRef = useRef<string | null>(null);
  const packId = pack.meta.id;
  const { phase } = state;

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  // GO: a fresh draw and run id, and the first sentence.
  const begin = () => {
    const draw = startRedPenDraw(pack, difficulty, arcade);

    drawRef.current = draw;
    runIdRef.current = newDuelId();
    dispatch({ type: "start", round: draw.next(), at: performance.now() });
  };

  const advance = () => {
    const round = drawRef.current?.next();

    if (round) {
      dispatch({ type: "next", round, at: performance.now() });
    }
  };

  const fuseLit = useRoundClock({ state, dispatch, begin, advance });

  // Word history: each run is sent once, at game over or when the player
  // leaves it (ADR 0008). The id is set at GO and cleared once sent.
  const queryClient = useQueryClient();
  const send = () => {
    const id = runIdRef.current;

    if (!id) {
      return;
    }

    runIdRef.current = null;
    const run = stateRef.current;

    save({
      startedAt: run.startedAt,
      record: redPenRecord(id, packId, run, performance.now()),
      // Every finished run's score is offered; it is sent if it may be a new best.
      best:
        run.phase === "gameOver"
          ? { packId, minigameId: RED_PEN_ID, score: run.score }
          : null,
      after: async () => {
        // The Wordbook's open rows ask the round log again for this run's
        // answers, and the next word mix reads the Wordbook as it now stands.
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: [WORD_STATS_KEY] }),
          queryClient.invalidateQueries({ queryKey: [WORDBOOK_KEY] }),
        ]);
      },
    });
  };
  const sendFromEffect = useEffectEvent(send);

  useEffect(() => {
    if (phase === "gameOver") {
      sendFromEffect();
    }
  }, [phase]);

  // Leaving mid-run (BACK) unmounts the screen; a closed tab loses it.
  useEffect(() => () => sendFromEffect(), []);

  /** START on the ready screen, or play again after game over. */
  const start = () => dispatch({ type: "countdown" });

  /** BACK during the run or at game over: sent as leaving it is, then the ready screen (#1175). */
  const toReady = () => {
    send();
    dispatch({ type: "ready" });
  };

  const tap = (index: number) =>
    dispatch({ type: "tap", index, at: performance.now() });
  const allGood = () => dispatch({ type: "allGood", at: performance.now() });
  const fix = (option: string) =>
    dispatch({ type: "fix", option, at: performance.now() });

  // Until the first sentence the run shows the ready screen's sample at the
  // chip's difficulty, and the time its first round will have (as `useDuel`).
  const waiting = phase === "idle" || phase === "countdown";
  const sample = waiting ? samplePenRound(pack, difficulty) : null;
  const shown = sample
    ? { ...state, round: sample, fuseMs: dealtFuse(state.minigame, 1, sample) }
    : state;

  return {
    state: shown,
    fuseLit,
    start,
    retrySave: retry,
    toReady,
    tap,
    allGood,
    fix,
  };
}
