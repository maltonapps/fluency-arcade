import { RULES } from "@fluency-arcade/core/config/game";
import {
  initialWordbies,
  type WordbiesAction,
  wordbiesReducer,
  type WordbiesState,
} from "@fluency-arcade/core/features/wordbies/wordbies";
import type { WordbiesDraw } from "@fluency-arcade/core/features/wordbies/wordbiesDraw";
import { wordbiesMode } from "@fluency-arcade/core/features/wordbies/wordbiesMode";
import {
  WORDBIES_RUN_SOUNDS,
  wordbiesSounds,
} from "@fluency-arcade/core/features/wordbies/wordbiesSounds";
import type {
  ArcadeBook,
  Difficulty,
  Direction,
} from "@fluency-arcade/core/game/types";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { useEffect, useEffectEvent, useReducer, useRef } from "react";
import { AppState } from "react-native";

import { useLoadSounds } from "@/features/sound/useLoadSounds";
import { usePlaySound } from "@/features/sound/usePlaySound";

import { type roomOf, runPauseAction } from "./wordbiesLayout";
import { answerAction, beatActions, wordbiesDraw } from "./wordbiesRun";

/** The run clock's beat: how often it checks whether anything drawn changes (`beatActions`). */
const CLOCK_MS = 50;

/**
 * A Wordbies run's controller, the web's (`useWordbies`) on this device:
 * wires core's pure reducer to the countdown, the run clock, Word Strike's
 * draw and the app going to the background, which pauses the run. Each run,
 * play again included, deals a fresh draw. `best` is the account's best in
 * this pack; null until it is read, or when that read failed.
 * `book` is what the run deals from (#1247).
 * `missed` is the account's missed items this way, worked in early (ADR
 * 0010); undefined offline or while it is read.
 */
export function useWordbies(
  pack: LanguagePack,
  difficulty: Difficulty,
  direction: Direction,
  book: ArcadeBook,
  best: number | null,
  missed: readonly string[] | undefined,
) {
  const [state, dispatch] = useReducer(wordbiesReducer, best, initialWordbies);
  // The run as the clock and answers last saw it, between renders.
  const stateRef = useRef(state);
  const drawRef = useRef<WordbiesDraw | null>(null);
  const { phase, count } = state;

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  useWordbiesSounds(state);

  // The account's best, once read: the reducer marks a new best against it.
  useEffect(() => {
    dispatch({ type: "loadBest", best });
  }, [best]);

  /**
   * Sends the clock's or an answer's action, and moves the run on in
   * `stateRef` at once, so a beat before the next render reads the run as
   * it now is. Read from the last render instead, every beat dealt the same
   * spawn again: on Android a deal can take longer than a beat, so the beats
   * ran back to back and React never rendered, for seconds (#1116).
   */
  const send = (action: WordbiesAction) => {
    stateRef.current = wordbiesReducer(stateRef.current, action);
    dispatch(action);
  };

  // Missed items read after GO are worked in from then on.
  useEffect(() => {
    if (missed?.length) {
      drawRef.current?.workIn(missed);
    }
  }, [missed]);

  // GO: a fresh draw. Only the countdown's timeout calls it.
  const begin = useEffectEvent(() => {
    drawRef.current = wordbiesDraw(
      pack,
      {
        direction,
        difficulty,
        arcade: book,
        answerBy: stateRef.current.mode.answerBy,
      },
      missed,
    );
    dispatch({ type: "start", at: performance.now() });
  });

  useEffect(() => {
    if (phase !== "countdown") {
      return;
    }

    const t = setTimeout(
      () => (count > 0 ? dispatch({ type: "tick" }) : begin()),
      count > 0 ? RULES.countdownBeatMs : RULES.countdownGoMs,
    );

    return () => clearTimeout(t);
  }, [phase, count]);

  // The run clock: arrivals, then the next Wordbie when one is due.
  const beat = useEffectEvent(() => {
    for (const action of beatActions(
      stateRef.current,
      performance.now(),
      pack,
      drawRef.current,
    )) {
      send(action);
    }
  });

  useEffect(() => {
    if (phase !== "playing") {
      return;
    }

    const id = setInterval(beat, CLOCK_MS);
    const subscription = AppState.addEventListener("change", (status) =>
      dispatch(runPauseAction(status, performance.now())),
    );

    // A browser's page hidden during the countdown sends no change at GO: the run starts paused.
    if (AppState.currentState === "background") {
      dispatch(runPauseAction("background", performance.now()));
    }

    return () => {
      clearInterval(id);
      subscription.remove();
    };
  }, [phase]);

  /** START on the ready screen, or play again after game over, played as its difficulty sets (#1253). */
  const start = () =>
    dispatch({ type: "countdown", mode: wordbiesMode(difficulty) });

  /** BACK to the ready screen (#1175); the screen sends the run first, as leaving does. */
  const ready = () => dispatch({ type: "ready" });

  /** An answer entered; the input keeps what was typed while a wrong answer's stun locks it. */
  const answer = (given: string) =>
    send(answerAction(stateRef.current, pack, given, performance.now()));

  /** The scene's size changed: its walk, a Wordbie and its widest tag, in points, so they never overlap (#1115). */
  const room = (size: ReturnType<typeof roomOf>) =>
    dispatch({ type: "room", ...size });

  return {
    state,
    start,
    ready,
    answer,
    room,
    /** Takes each step of the run's save (`useSaveGame`). */
    onSaveStep: dispatch,
  };
}

/** Plays a run's sounds (ADR 0016): each change in what it shows plays the sounds `wordbiesSounds` picks for it, once, unless sound is off. They load as the ready screen opens. */
function useWordbiesSounds(state: WordbiesState) {
  const play = usePlaySound();
  const prev = useRef<WordbiesState | null>(null);
  const playFromEffect = useEffectEvent((next: WordbiesState) => {
    for (const sound of wordbiesSounds(prev.current, next)) {
      play(sound);
    }

    prev.current = next;
  });

  useLoadSounds(WORDBIES_RUN_SOUNDS);

  useEffect(() => {
    playFromEffect(state);
  }, [state]);
}
