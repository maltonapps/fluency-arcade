import { RULES, WORDBIES_ID } from "@fluency-arcade/core/config/game";
import {
  initialWordbies,
  spawnDue,
  wordbiesReducer,
} from "@fluency-arcade/core/features/wordbies/wordbies";
import {
  startWordbiesDraw,
  type WordbiesDraw,
} from "@fluency-arcade/core/features/wordbies/wordbiesDraw";
import {
  dealWordbie,
  wordbieHit,
} from "@fluency-arcade/core/features/wordbies/wordbiesMatch";
import { wordbiesMode } from "@fluency-arcade/core/features/wordbies/wordbiesMode";
import { wordbiesRecord } from "@fluency-arcade/core/features/wordbies/wordbiesRecord";
import type {
  ArcadeBook,
  Difficulty,
  Direction,
} from "@fluency-arcade/core/game/types";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useEffectEvent, useReducer, useRef } from "react";

import { loadMissedOrOffline, newDuelId } from "@/features/duel/history";
import { useGameSave } from "@/features/duel/useGameSave";
import { WORD_STATS_KEY } from "@/features/wordbook/wordStats";

/** The run clock's beat: how often Wordbies are checked for arriving and the next one for setting off. */
const CLOCK_MS = 50;

/**
 * A Wordbies run's controller: wires the pure reducer to the countdown, the
 * run clock, Wordbies' draw (the next set of words every three waves), the tab
 * being hidden, the best score and word history (accounts only). Each run,
 * play again included, deals a fresh draw.
 */
export function useWordbies(
  pack: LanguagePack,
  difficulty: Difficulty,
  direction: Direction,
  /** What the run deals from at GO (#1247). */
  arcade: ArcadeBook,
  /** The account's best in this pack, as the page read it; null for a guest. */
  best: number | null,
) {
  const mode = wordbiesMode(difficulty);
  const [state, dispatch] = useReducer(wordbiesReducer, best, initialWordbies);
  const { save, retry } = useGameSave(dispatch);
  const stateRef = useRef(state);
  const drawRef = useRef<WordbiesDraw | null>(null);
  // The account's missed Word Strike items this way, worked in early (ADR 0010); null for a guest or while loading.
  const missedRef = useRef<string[] | null>(null);
  const runIdRef = useRef<string | null>(null);
  const packId = pack.meta.id;
  const { phase, count } = state;

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  useEffect(() => {
    let live = true;
    const load = async () => {
      // Offline (undefined): this run deals no missed items early.
      const lists = await loadMissedOrOffline(packId, [direction]);

      if (!live || !lists) {
        return;
      }

      const itemIds = lists[direction] ?? [];

      missedRef.current = itemIds;
      drawRef.current?.workIn(itemIds);
    };

    void load();

    return () => {
      live = false;
    };
  }, [packId, direction]);

  // GO: a fresh draw and run id. Only the countdown's timeout calls it.
  const begin = useEffectEvent(() => {
    const draw = startWordbiesDraw(pack, {
      direction,
      difficulty,
      arcade,
      answerBy: mode.answerBy,
    });

    if (missedRef.current?.length) {
      draw.workIn(missedRef.current);
    }

    drawRef.current = draw;
    runIdRef.current = newDuelId();
    dispatch({ type: "start", at: performance.now() });
  });

  useEffect(() => {
    if (phase !== "countdown") {
      return;
    }

    const t = window.setTimeout(
      () => (count > 0 ? dispatch({ type: "tick" }) : begin()),
      count > 0 ? RULES.countdownBeatMs : RULES.countdownGoMs,
    );

    return () => window.clearTimeout(t);
  }, [phase, count]);

  // The run clock: arrivals, then the next Wordbie when one is due, dealt
  // so that no two on screen share an answer.
  const beat = useEffectEvent(() => {
    const at = performance.now();
    const draw = drawRef.current;

    dispatch({ type: "clock", at });

    // A new wave may draw the next set of words.
    draw?.atWave(stateRef.current.wave);

    if (draw && spawnDue(stateRef.current, at)) {
      const round = dealWordbie(pack, draw, stateRef.current.walking);

      if (round) {
        dispatch({ type: "spawn", round, at });
      }
    }
  });

  useEffect(() => {
    if (phase !== "playing") {
      return;
    }

    const id = window.setInterval(beat, CLOCK_MS);
    const onVisibility = () =>
      dispatch({
        type: document.hidden ? "pause" : "resume",
        at: performance.now(),
      });

    document.addEventListener("visibilitychange", onVisibility);

    // A tab hidden during the countdown sends no change at GO: the run starts paused.
    if (document.hidden) {
      onVisibility();
    }

    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [phase]);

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
      record: wordbiesRecord(id, packId, direction, run, performance.now()),
      // Every finished run's score is offered; it is sent if it may be a new best.
      best:
        run.phase === "gameOver"
          ? { packId, minigameId: WORDBIES_ID, score: run.score }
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
  const start = () => dispatch({ type: "countdown", mode });

  /** BACK during the run or at game over: sent as leaving it is, then the ready screen (#1175). */
  const toReady = () => {
    send();
    dispatch({ type: "ready" });
  };

  /**
   * An answer entered: it knocks out the closest Wordbie it is an accepted
   * answer for, or is wrong. False while a wrong answer's stun locks the
   * input, so the input keeps what was typed.
   */
  const answer = (given: string): boolean => {
    const at = performance.now();
    const now = stateRef.current;

    if (at < now.stunUntil) {
      return false;
    }

    dispatch({
      type: "answer",
      hit: wordbieHit(pack, now.walking, given),
      given,
      at,
    });

    return true;
  };

  /** The scene's size changed: its walk, a Wordbie and its widest tag, in pixels, so they never overlap (#1115). */
  const room = (walk: number, wordbie: number, tag: number) =>
    dispatch({ type: "room", walk, wordbie, tag });

  return { state, start, retrySave: retry, toReady, answer, room };
}
