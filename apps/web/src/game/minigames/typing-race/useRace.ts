import { AVALANCHE, RACE, RULES } from "@fluency-arcade/core/config/game";
import { missedIds } from "@fluency-arcade/core/features/coach/gameOverTip";
import { runChase } from "@fluency-arcade/core/game/minigames/typing-race/avalanche";
import {
  initialRace,
  raceReducer,
  raceScore,
  runLength,
} from "@fluency-arcade/core/game/minigames/typing-race/race";
import { runsLow } from "@fluency-arcade/core/game/minigames/typing-race/raceInput";
import { raceRecord } from "@fluency-arcade/core/game/minigames/typing-race/raceRecord";
import { raceRounds } from "@fluency-arcade/core/game/minigames/typing-race/raceRounds";
import {
  dealAhead,
  type RaceDraw,
  racePool,
  startRaceDraw,
} from "@fluency-arcade/core/game/minigames/typing-race/raceText";
import { splitTyped } from "@fluency-arcade/core/game/minigames/typing-race/raceWord";
import type { ArcadeBook, Difficulty } from "@fluency-arcade/core/game/types";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { useQueryClient } from "@tanstack/react-query";
import {
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useReducer,
  useRef,
  useState,
} from "react";

import { getBest } from "@/features/account/progress";
import { usePrefetchGameOverReads } from "@/features/coach/usePrefetchGameOverReads";
import { loadMissedOrOffline, newDuelId } from "@/features/duel/history";
import { useGameSave } from "@/features/duel/useGameSave";
import { WORD_STATS_KEY } from "@/features/wordbook/wordStats";

/**
 * An Avalanche run's controller: wires the pure reducer to the countdown,
 * the clock counting up until the snow catches Stik (#923), the text's draw order, the best score and word history
 * (accounts only). Each run, play again included, deals a fresh draw.
 */
export function useRace(
  pack: LanguagePack,
  difficulty: Difficulty,
  /** What the run deals from (#1247); absent, the difficulty's tiers. */
  arcade?: ArcadeBook,
  /** A Learn page's grammar point (#1031), over `arcade`; absent for none. */
  grammar?: string,
) {
  const [state, dispatch] = useReducer(raceReducer, undefined, initialRace);
  // The clock's last tick (`performance.now()`): one clock for the HUD and Avalanche run's chase.
  const [now, setNow] = useState(0);
  const { save, retry } = useGameSave(dispatch);
  const stateRef = useRef(state);
  const drawRef = useRef<RaceDraw | null>(null);
  // The account's missed Typing race items, worked in early (ADR 0010); null for a guest or while loading.
  const missedRef = useRef<string[] | null>(null);
  const runIdRef = useRef<string | null>(null);
  const packId = pack.meta.id;
  const { phase, count, startedAt } = state;

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  useEffect(() => {
    dispatch({ type: "loadBest", best: getBest(packId, "typing-race") });
  }, [packId]);

  useEffect(() => {
    let live = true;
    const load = async () => {
      // Offline (undefined): this run deals no missed items early.
      const lists = await loadMissedOrOffline(packId, ["typing"]);

      if (!live || !lists) {
        return;
      }

      const itemIds = [...new Set(Object.values(lists).flat())];

      missedRef.current = itemIds;
      drawRef.current?.workIn(itemIds);
    };

    void load();

    return () => {
      live = false;
    };
  }, [packId]);

  // GO: a fresh draw, run id and clock, and the first stretch of text.
  // Only the countdown's timeout calls it.
  const begin = useEffectEvent(() => {
    const draw = startRaceDraw(racePool(pack, { difficulty, grammar, arcade }));

    if (missedRef.current?.length) {
      draw.workIn(missedRef.current);
    }

    drawRef.current = draw;
    runIdRef.current = newDuelId();
    dispatch({
      type: "start",
      pieces: dealAhead(draw, RACE.wordsAhead),
      // No time limit: the run lasts until the snow catches Stik (#923).
      at: performance.now(),
    });
  });

  // A layout effect sets each beat's timer in the commit that shows the beat,
  // so no beat (GO above all) is on screen with its timer not yet set.
  useLayoutEffect(() => {
    if (phase !== "countdown") {
      return;
    }

    const t = window.setTimeout(
      () => (count > 0 ? dispatch({ type: "tick" }) : begin()),
      count > 0 ? RULES.countdownBeatMs : RULES.countdownGoMs,
    );

    return () => window.clearTimeout(t);
  }, [phase, count]);

  // A run has no last band: its missed items are final once their piece is
  // typed, so game over's tip is read each time a missed piece is finished,
  // before the run is sent.
  const tipRead = usePrefetchGameOverReads(
    packId,
    phase === "playing" ? missedIds(raceRounds(state)) : null,
    startedAt,
  );
  const holdForTip = useEffectEvent(() => tipRead(RACE.tipHoldMs));

  // The clock runs from the first moment the player can type, not their first
  // key. The snow catching Stik stops the run: typing stops counting there,
  // and he tumbles under CAUGHT! before game over.
  useEffect(() => {
    if (phase !== "playing") {
      return;
    }

    let live = true;
    // After his tumble the board holds while a miss's read is still on its
    // way, so game over's strip is laid out at its tip's size.
    const finish = async () => {
      try {
        await holdForTip();
      } catch {
        // Never thrown: the reads fall back themselves.
      }

      if (live) {
        dispatch({ type: "timeUp" });
      }
    };
    const id = window.setInterval(() => {
      const at = performance.now();
      const race = stateRef.current;
      const { caughtAt } = runChase(race, difficulty, at);

      setNow(at);

      if (caughtAt == null) {
        return;
      }

      if (race.stoppedAt == null) {
        dispatch({ type: "stop", at: caughtAt });
      }

      if (at >= caughtAt + AVALANCHE.tumbleMs) {
        window.clearInterval(id);
        void finish();
      }
    }, 100);

    return () => {
      live = false;
      window.clearInterval(id);
    };
  }, [phase, startedAt, difficulty]);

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
      record: raceRecord(id, packId, run, performance.now()),
      // Every finished run's score is offered; it is sent if it may be a new best.
      best:
        run.phase === "gameOver"
          ? { packId, minigameId: "typing-race", score: raceScore(run).wpm }
          : null,
      after: async () => {
        // The Wordbook's open rows ask the round log again for this run's words.
        await queryClient.invalidateQueries({ queryKey: [WORD_STATS_KEY] });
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

  /**
   * What the input holds now; returns the word still being typed, which the
   * input keeps once the words before a space are finished. More text is
   * dealt whenever fewer than half a deal's words are left ahead.
   */
  const type = (value: string, composing: string): string => {
    const draw = drawRef.current;

    if (draw && runsLow(stateRef.current, value, composing)) {
      dispatch({ type: "deal", pieces: dealAhead(draw, RACE.wordsAhead) });
    }

    dispatch({ type: "input", value, composing, at: performance.now() });

    return splitTyped(value, composing).rest;
  };

  /** Enter finishes the word typed so far, as Space does. */
  const enter = () => dispatch({ type: "enter", at: performance.now() });

  // A tick from the run before can still be in `now` until this run's first.
  const at = Math.max(now, startedAt);
  /** Whole seconds survived, standing still once the run has stopped: none before GO. */
  const secondsSurvived =
    phase === "playing" || phase === "gameOver"
      ? Math.floor(runLength(state, at) / 1000)
      : 0;

  return {
    state,
    now: at,
    secondsSurvived,
    start,
    retrySave: retry,
    toReady,
    type,
    enter,
  };
}
