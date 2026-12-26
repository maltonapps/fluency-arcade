/**
 * Typing race's rules as a pure reducer (ADR 0002): the player types the
 * dealt text word by word, in Avalanche run until the snow catches Stik
 * (#923). Timed actions carry `at`; the
 * controller deals text and runs the clock. Relative imports keep it
 * loadable by `node --test`.
 */
import { RULES } from "../../../config/game.ts";
import {
  NOT_SAVED_YET,
  type SaveAction,
  type SavedGame,
  withSave,
} from "../../../features/duel/gameSave.ts";
import type { Phase, ReadyAction } from "../../types.ts";
import type { RacePiece } from "./raceText.ts";
import { isRightWord, rightParts, splitTyped } from "./raceWord.ts";

/** A run has no rounds to resolve: the ready screen, the countdown, typing, then game over. */
type RacePhase = Exclude<Phase, "resolving">;

/** One word of the text as typed, up to a Space, and the index of the piece it belongs to. */
interface RaceWord {
  text: string;
  /** The words it counts as: itself, or a sentence without spaces' own words (#1375). */
  parts: string[];
  piece: number;
}

/** A finished word: what was typed, whether it was right, and from its first key to its Space. */
interface DoneWord {
  typed: string;
  right: boolean;
  startedAt: number;
  endedAt: number;
}

/** A word the score and the chase count (#1375): part `part` of `words[word]`. */
interface CountedWord {
  word: number;
  part: number;
  right: boolean;
  endedAt: number;
}

export interface RaceState extends SavedGame {
  phase: RacePhase;
  /** The countdown's number; 0 is GO. */
  count: number;
  pieces: RacePiece[];
  /** Every word dealt so far; the current word is `words[done.length]`. */
  words: RaceWord[];
  done: DoneWord[];
  /** The words counted so far, in the order they were: those of `done`, and those typed right so far in the current one. A word retyped wrong is in it twice: its last entry is its score. */
  counted: CountedWord[];
  /** The current word as typed, a syllable being composed included. */
  typed: string;
  /** The syllable the keyboard is still composing at the end of `typed`; empty when none. */
  composing: string;
  /** When the current word's first key was typed; null before it. */
  wordStartedAt: number | null;
  /** When typing opened (the clock's start), in ms. */
  startedAt: number;
  /** The account's best WPM; null for a guest and while it loads. */
  best: number | null;
  /** The account's best when this run started (Avalanche run's pace); null for a guest or a first run. */
  bestAtStart: number | null;
  /** When the run stopped (the snow caught Avalanche run's Stik); null while it hasn't. */
  stoppedAt: number | null;
}

export type RaceAction =
  | { type: "loadBest"; best: number | null }
  | { type: "countdown" }
  | { type: "tick" }
  | { type: "start"; pieces: RacePiece[]; at: number }
  | { type: "deal"; pieces: RacePiece[] }
  | { type: "input"; value: string; composing: string; at: number }
  | { type: "enter"; at: number }
  | { type: "stop"; at: number }
  | { type: "timeUp" }
  | SaveAction
  | ReadyAction;

export function initialRace(): RaceState {
  return {
    phase: "idle",
    count: RULES.countdownFrom,
    pieces: [],
    words: [],
    done: [],
    counted: [],
    typed: "",
    composing: "",
    wordStartedAt: null,
    startedAt: 0,
    best: null,
    bestAtStart: null,
    stoppedAt: null,
    ...NOT_SAVED_YET,
  };
}

const wordsOf = (pieces: readonly RacePiece[], from: number): RaceWord[] =>
  pieces.flatMap((p, i) =>
    p.words.map((text) => ({
      text,
      parts: p.tiles ?? [text],
      piece: from + i,
    })),
  );

/**
 * The current word's parts that count now, `typed` so far: each one typed
 * right but the last, which its Space finishes. Once `finished` the rest
 * count too, the wrong ones last, so a word with a mistake ends on it. A
 * part typed right counts once; one retyped wrong since counts again as
 * wrong, which the score goes by, so the lead it won is never taken back.
 */
function count(
  state: RaceState,
  typed: string,
  at: number,
  finished: boolean,
): CountedWord[] {
  const word = state.done.length;
  const parts = state.words.at(word)?.parts ?? [];
  const before = new Set(
    state.counted.filter((c) => c.word === word).map((c) => c.part),
  );
  const fresh = rightParts(parts, typed)
    .map((right, part) => ({ word, part, right, endedAt: at }))
    .filter(
      (c) =>
        (finished || (c.right && c.part < parts.length - 1)) &&
        !(c.right && before.has(c.part)),
    );

  return [
    ...state.counted,
    ...fresh.filter((c) => c.right),
    ...fresh.filter((c) => !c.right),
  ];
}

/** The current word finished as typed, timed from its first key. */
function finish(state: RaceState, typed: string, at: number): RaceState {
  const shown = state.words.at(state.done.length);

  if (!shown) {
    return state;
  }

  const done: DoneWord = {
    typed,
    right: isRightWord(shown.text, typed),
    startedAt: state.wordStartedAt ?? at,
    endedAt: at,
  };

  return {
    ...state,
    done: [...state.done, done],
    counted: count(state, typed, at, true),
    wordStartedAt: null,
  };
}

const typing = (state: RaceState) =>
  state.phase === "playing" && state.stoppedAt == null;

function typed(
  state: RaceState,
  value: string,
  composing: string,
  at: number,
): RaceState {
  const { finished, rest } = splitTyped(value, composing);
  let next = state;

  for (const word of finished) {
    next = finish(
      { ...next, wordStartedAt: next.wordStartedAt ?? at },
      word,
      at,
    );
  }

  return {
    ...next,
    counted: count(
      next,
      rest.slice(0, rest.length - composing.length),
      at,
      false,
    ),
    typed: rest,
    composing,
    wordStartedAt: rest ? (next.wordStartedAt ?? at) : null,
  };
}

export function raceReducer(state: RaceState, action: RaceAction): RaceState {
  switch (action.type) {
    case "loadBest":
      return { ...state, best: action.best };

    case "countdown":
      if (state.phase !== "idle" && state.phase !== "gameOver") {
        return state;
      }

      return { ...initialRace(), best: state.best, phase: "countdown" };

    case "save":
      return withSave(state, action);

    case "ready":
      return state.phase === "idle"
        ? state
        : { ...initialRace(), best: state.best };

    case "tick":
      if (state.phase !== "countdown" || state.count === 0) {
        return state;
      }

      return { ...state, count: state.count - 1 };

    case "start":
      if (state.phase !== "countdown") {
        return state;
      }

      return {
        ...state,
        phase: "playing",
        pieces: action.pieces,
        words: wordsOf(action.pieces, 0),
        startedAt: action.at,
        bestAtStart: state.best,
      };

    case "deal":
      return {
        ...state,
        pieces: [...state.pieces, ...action.pieces],
        words: [...state.words, ...wordsOf(action.pieces, state.pieces.length)],
      };

    case "input":
      return typing(state)
        ? typed(state, action.value, action.composing, action.at)
        : state;

    case "enter":
      if (!typing(state) || state.composing || !state.typed) {
        return state;
      }

      return { ...finish(state, state.typed, action.at), typed: "" };

    // Words finished after `at` (typed before the controller saw it) don't count.
    case "stop":
      if (state.phase !== "playing" || state.stoppedAt != null) {
        return state;
      }

      return {
        ...state,
        stoppedAt: action.at,
        done: state.done.filter((d) => d.endedAt <= action.at),
        counted: state.counted.filter((c) => c.endedAt <= action.at),
        typed: "",
        composing: "",
        wordStartedAt: null,
      };

    case "timeUp": {
      if (state.phase !== "playing") {
        return state;
      }

      const { wpm } = raceScore(state);

      return {
        ...state,
        phase: "gameOver",
        beatsBest: state.best != null && wpm > state.best,
      };
    }

    default: {
      const unhandled: never = action;

      throw new Error(`Unknown race action ${JSON.stringify(unhandled)}`);
    }
  }
}

/** How long the run has lasted at `at`, from GO to its stop if that came sooner. */
export function runLength(
  state: Pick<RaceState, "startedAt" | "stoppedAt">,
  at: number,
): number {
  const { startedAt, stoppedAt } = state;
  const end = Math.min(at, stoppedAt ?? Infinity);

  return Math.max(0, end - startedAt);
}

/**
 * WPM counts whole words right, not characters / 5, so Korean and Latin
 * packs score alike, and a sentence written without spaces by its own words
 * (#1375); it is also the run's score. It is taken over the time
 * the run has lasted at `at` (its stop by default), so runs of any length
 * compare. Accuracy is right words of
 * finished ones, 100% before the first.
 */
export function raceScore(state: RaceState, at = Infinity) {
  const scored = new Map(
    state.counted.map((c) => [`${String(c.word)}.${String(c.part)}`, c.right]),
  );
  const finished = scored.size;
  const right = [...scored.values()].filter(Boolean).length;
  const ms = runLength(state, at);

  return {
    right,
    finished,
    wpm:
      right > 0 && ms > 0 && Number.isFinite(ms)
        ? Math.round((right * 60_000) / ms)
        : 0,
    accuracy: finished ? Math.round((right / finished) * 100) : 100,
  };
}

/**
 * Seconds as m:ss, the minutes running on past 59. Hand-written:
 * `Intl.DurationFormat` isn't in every browser the game supports yet.
 */
export const clockText = (seconds: number): string =>
  `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
