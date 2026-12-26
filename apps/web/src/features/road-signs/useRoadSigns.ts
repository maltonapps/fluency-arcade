import { ROAD_SIGNS_ID } from "@fluency-arcade/core/config/game";
import { ROAD_SIGNS } from "@fluency-arcade/core/config/roadSigns";
import {
  initialRoadSigns,
  moreToAnswer,
  roadSignsReducer,
} from "@fluency-arcade/core/features/road-signs/roadSigns";
import { roadSignsRecord } from "@fluency-arcade/core/features/road-signs/roadSignsRecord";
import {
  sampleSign,
  startSignDraw,
} from "@fluency-arcade/core/features/road-signs/signRounds";
import { signTime } from "@fluency-arcade/core/features/road-signs/signTime";
import type {
  ArcadeBook,
  Difficulty,
  Round,
} from "@fluency-arcade/core/game/types";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useEffectEvent, useReducer, useRef, useState } from "react";

import { newDuelId } from "@/features/duel/history";
import { useGameSave } from "@/features/duel/useGameSave";
import { WORDBOOK_KEY } from "@/features/wordbook/wordbookQuery";
import { WORD_STATS_KEY } from "@/features/wordbook/wordStats";
import { useRoundClock } from "@/game/useRoundClock";

/**
 * A Road signs run's controller (#1318): wires the pure reducer to a solo
 * duel's clock (the countdown, the answer time, the hold after each
 * outcome), the signs' own time on the road, the run's draw, the best
 * score and word history (accounts only). Each run, play again included,
 * deals a fresh draw.
 */
export function useRoadSigns(
  pack: LanguagePack,
  difficulty: Difficulty,
  /** What the run deals from at GO (#1247). */
  arcade: ArcadeBook,
  /** The account's best in this pack, as the page read it; null for a guest. */
  best: number | null,
) {
  const [state, dispatch] = useReducer(roadSignsReducer, undefined, () =>
    initialRoadSigns(sampleSign(pack), best),
  );
  const { save, retry } = useGameSave(dispatch);
  const stateRef = useRef(state);
  const drawRef = useRef<{ next: () => Round[] } | null>(null);
  const runIdRef = useRef<string | null>(null);
  // The next round's signs wait here while the tab is hidden.
  const heldRef = useRef(false);
  // A sign that passed while the tab was hidden waits here to be shown again.
  const unseenRef = useRef(false);
  const [showing, setShowing] = useState(0);
  const packId = pack.meta.id;
  const { phase, step, turn, signs, signMs } = state;

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  // GO: a fresh draw and run id, and the first round's signs.
  const begin = () => {
    const draw = startSignDraw(pack, difficulty, arcade);

    drawRef.current = draw;
    runIdRef.current = newDuelId();
    heldRef.current = false;
    unseenRef.current = false;
    dispatch({
      type: "go",
      signs: draw.next(),
      difficulty,
      at: performance.now(),
    });
  };

  const deal = () => {
    const dealt = drawRef.current?.next();

    if (dealt) {
      dispatch({ type: "deal", signs: dealt, at: performance.now() });
    }
  };

  // After an outcome's hold: HARD's second answer, or the next round's
  // signs, which wait for a hidden tab to be seen again, as Wordbies pauses.
  const advance = () => {
    if (moreToAnswer(stateRef.current)) {
      dispatch({ type: "answerNext", at: performance.now() });
    } else if (document.hidden) {
      heldRef.current = true;
    } else {
      deal();
    }
  };
  const dealFromEffect = useEffectEvent(deal);

  useEffect(() => {
    const onVisible = () => {
      if (document.hidden) {
        return;
      }

      if (unseenRef.current) {
        unseenRef.current = false;
        setShowing((n) => n + 1);
      }

      if (heldRef.current) {
        heldRef.current = false;
        dealFromEffect();
      }
    };

    document.addEventListener("visibilitychange", onVisible);

    return () => document.removeEventListener("visibilitychange", onVisible);
  }, []);

  const fuseLit = useRoundClock({ state, dispatch, begin, advance });

  // A sign rides in, stands for the sign time and rides out; HARD's first
  // leaves the road empty a moment before its second. One that passed in a
  // hidden tab is shown again (`showing`) once the tab is seen, so no
  // answer time runs for a sign nobody saw.
  const last = turn + 1 >= signs.length;

  useEffect(() => {
    if (phase !== "playing" || step !== "sign") {
      return;
    }

    const t = window.setTimeout(
      () => {
        if (document.hidden) {
          unseenRef.current = true;
        } else {
          dispatch({ type: "passed", at: performance.now() });
        }
      },
      2 * ROAD_SIGNS.rideMs + signMs + (last ? 0 : ROAD_SIGNS.betweenMs),
    );

    return () => window.clearTimeout(t);
  }, [phase, step, turn, signs, signMs, last, showing]);

  // Word history: each run is sent once, at game over or when the player
  // leaves it (ADR 0008). The id is set at GO and cleared once sent.
  const queryClient = useQueryClient();
  const send = () => {
    const id = runIdRef.current;

    if (!id) {
      return;
    }

    runIdRef.current = null;
    heldRef.current = false;
    const run = stateRef.current;

    save({
      startedAt: run.startedAt,
      record: roadSignsRecord(id, packId, run, performance.now()),
      // Every finished run's score is offered; it is sent if it may be a new best.
      best:
        run.phase === "gameOver"
          ? { packId, minigameId: ROAD_SIGNS_ID, score: run.score }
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

  const pick = (option: string) =>
    dispatch({ type: "pick", option, at: performance.now() });

  // Until GO the scene's chip and the answer row follow the ready screen's difficulty chip.
  const waiting = phase === "idle" || phase === "countdown";
  const shown = waiting
    ? { ...state, difficulty, signMs: signTime(1, difficulty) }
    : state;

  return {
    state: shown,
    showing,
    fuseLit,
    start,
    retrySave: retry,
    toReady,
    pick,
  };
}
