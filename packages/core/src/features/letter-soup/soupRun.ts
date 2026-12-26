/**
 * A Letter soup run's rules (#1290): bowls of letters dealt one after
 * another, each word found by pressing its first and last letter before the
 * bowl's time runs out. Plain functions, the same in every app; relative
 * imports keep it loadable by `node --test`.
 */
import { LETTER_SOUP_ID, RULES } from "../../config/game.ts";
import { LETTER_SOUP } from "../../config/letterSoup.ts";
import type {
  Difficulty,
  PlayedRound,
  ReadyAction,
  Round,
} from "../../game/types.ts";
import {
  NOT_SAVED_YET,
  type SaveAction,
  type SavedGame,
  withSave,
} from "../duel/gameSave.ts";
import { pickedCells, type Pot, wordPicked } from "./soupGrid.ts";
import { flamesLit } from "./soupLook.ts";

/** A bowl as it is dealt: its pot, and each hidden word's Word Strike round in the pot's order. A round's prompt is the word's clue. */
export interface Bowl {
  pot: Pot;
  rounds: Round[];
}

/** The band over the pot between two bowls, until `until`: the next BOWL's, or TIME UP while the words left show. */
interface SoupBand {
  kind: "cleared" | "timeUp";
  until: number;
}

/**
 * "idle" is the ready screen with START; "countdown" runs 3, 2, 1, GO; a run
 * plays until the hearts run out.
 */
type SoupPhase = "idle" | "countdown" | "playing" | "gameOver";

export interface SoupState extends SavedGame {
  phase: SoupPhase;
  /** The run's difficulty, from START's chip: its pot and its time. */
  difficulty: Difficulty;
  /** The countdown's number; 0 is GO. */
  count: number;
  hearts: number;
  /** BOWL n, from 1: one more than the bowls cleared. */
  bowl: number;
  /** Pots dealt this run, a timed-out bowl's included: each pot's key. */
  pots: number;
  /** The bowl on the board; null before GO. */
  dealt: Bowl | null;
  /** The hidden words found in this bowl, as places in its pot, in the order found. */
  found: number[];
  /** The letter held, gold: the first of two presses; null with none. */
  held: number | null;
  /** The letter whose press just found a word: pressing it again holds nothing, until another letter is pressed. */
  done: number | null;
  /** The last pick that wasn't a hidden word, shaking until `until`; null with none. */
  wrong: { cells: number[]; until: number } | null;
  /** Counts each such pick, so the shake replays. */
  wrongKey: number;
  /** When this bowl's time started, and how long it has. */
  dealtAt: number;
  timeMs: number;
  /** The run clock, as of the time bar's last change. */
  clockAt: number;
  band: SoupBand | null;
  /** When the tab was hidden, pausing the run; null while it plays. */
  pausedAt: number | null;
  score: number;
  /** When the run's first bowl was dealt, on the run clock. */
  startedAt: number;
  /** Each word as word history keeps it: found is right, left at TIME UP too slow. */
  rounds: PlayedRound[];
  /** The account's best score; null for a guest, who has none (ADR 0008). */
  best: number | null;
  /** Counts each heart lost, so the heart break and Stik's wince replay. */
  hurtKey: number;
}

export type SoupAction =
  /** START, or play again after game over, at the ready screen's difficulty. */
  | { type: "countdown"; difficulty: Difficulty }
  | { type: "tick" }
  /** GO: the first bowl is dealt and its time starts. */
  | { type: "start"; bowl: Bowl; at: number }
  /** The next bowl, once one is due (`dealDue`); otherwise nothing happens. */
  | { type: "deal"; bowl: Bowl; at: number }
  /** A letter pressed, by its cell. */
  | { type: "press"; cell: number; at: number }
  /** Escape: lets go of the held letter. */
  | { type: "release" }
  /** The run clock moved on: the time bar, TIME UP, and game over after the last one. */
  | { type: "clock"; at: number }
  | { type: "pause"; at: number }
  | { type: "resume"; at: number }
  | SaveAction
  | ReadyAction;

/** An account's Letter soup best in a pack, from its best scores there; 0 before its first run. */
export const soupBest = (bests: Readonly<Partial<Record<string, number>>>) =>
  bests[LETTER_SOUP_ID] ?? 0;

/** A bowl's time: the difficulty's, less a step for each bowl cleared, down to its floor. */
export function bowlTime(difficulty: Difficulty, cleared: number): number {
  const { timeMs, floorMs } = LETTER_SOUP.pots[difficulty];

  return Math.max(floorMs, timeMs - cleared * LETTER_SOUP.timeStepMs);
}

export function initialSoup(best: number | null): SoupState {
  return {
    phase: "idle",
    difficulty: "normal",
    count: RULES.countdownFrom,
    hearts: LETTER_SOUP.hearts,
    bowl: 1,
    pots: 0,
    dealt: null,
    found: [],
    held: null,
    done: null,
    wrong: null,
    wrongKey: 0,
    dealtAt: 0,
    timeMs: bowlTime("normal", 0),
    clockAt: 0,
    band: null,
    pausedAt: null,
    score: 0,
    startedAt: 0,
    rounds: [],
    best,
    ...NOT_SAVED_YET,
    hurtKey: 0,
  };
}

/** Whether the next bowl is due: the band between two bowls is over, and a heart is left. */
export const dealDue = (state: SoupState, at: number): boolean =>
  state.phase === "playing" &&
  state.pausedAt === null &&
  state.hearts > 0 &&
  state.band !== null &&
  at >= state.band.until;

/** A fresh bowl on the board, its time starting now. */
const withBowl = (state: SoupState, bowl: Bowl, at: number): SoupState => ({
  ...state,
  dealt: bowl,
  pots: state.pots + 1,
  found: [],
  held: null,
  done: null,
  wrong: null,
  band: null,
  dealtAt: at,
  clockAt: at,
  timeMs: bowlTime(state.difficulty, state.bowl - 1),
});

/**
 * A hidden word found by a press on `cell`: its points and its round, and
 * with the bowl's last word the bowl's points and the BOWL band. The round
 * has no answer time: a bowl's clues all show at once, so no clock runs
 * from one clue to its word, and the run is kept as Word Strike rounds,
 * whose answer times are read as how fast a word is recalled.
 */
function found(
  state: SoupState,
  bowl: Bowl,
  place: number,
  cell: number,
  at: number,
) {
  const round = bowl.rounds[place];
  const all = [...state.found, place];
  const cleared = all.length === bowl.pot.placed.length;
  const next: SoupState = {
    ...state,
    found: all,
    held: null,
    done: cell,
    score:
      state.score +
      LETTER_SOUP.wordPoints * round.tier +
      (cleared ? LETTER_SOUP.bowlPoints : 0),
    rounds: [
      ...state.rounds,
      {
        round,
        reason: "correct",
        given: round.reveal.text,
        answerMs: null,
        atMs: at - state.startedAt,
        stage: state.bowl,
      },
    ],
  };

  return cleared
    ? {
        ...next,
        wrong: null,
        bowl: state.bowl + 1,
        band: { kind: "cleared" as const, until: at + LETTER_SOUP.bowlBandMs },
      }
    : next;
}

function pressed(state: SoupState, cell: number, at: number): SoupState {
  const { dealt, held } = state;

  if (
    state.phase !== "playing" ||
    !dealt ||
    state.band ||
    state.pausedAt !== null ||
    cell < 0 ||
    cell >= dealt.pot.letters.length
  ) {
    return state;
  }

  // A second tap on the letter that just finished a word (a double tap) holds nothing.
  if (held === null && cell === state.done) {
    return state;
  }

  if (held === null || held === cell) {
    return { ...state, held: held === null ? cell : null, done: null };
  }

  const place = wordPicked(dealt.pot, state.found, held, cell);

  if (place !== null) {
    return found(state, dealt, place, cell, at);
  }

  return {
    ...state,
    held: null,
    done: null,
    wrong: {
      cells: pickedCells(dealt.pot.side, held, cell),
      until: at + LETTER_SOUP.wrongMs,
    },
    wrongKey: state.wrongKey + 1,
  };
}

/** TIME UP: a heart breaks, and each word left is too slow, shown while the band lasts. */
function timeUp(state: SoupState, bowl: Bowl, at: number): SoupState {
  const left = bowl.rounds.filter((_, i) => !state.found.includes(i));

  return {
    ...state,
    hearts: state.hearts - 1,
    hurtKey: state.hurtKey + 1,
    held: null,
    wrong: null,
    clockAt: at,
    band: { kind: "timeUp", until: at + LETTER_SOUP.timeUpMs },
    rounds: [
      ...state.rounds,
      ...left.map((round) => ({
        round,
        reason: "timeout" as const,
        answerMs: null,
        atMs: at - state.startedAt,
        stage: state.bowl,
      })),
    ],
  };
}

function clocked(state: SoupState, at: number): SoupState {
  const { dealt, band } = state;

  if (state.phase !== "playing" || state.pausedAt !== null || !dealt) {
    return state;
  }

  if (band) {
    if (state.hearts > 0 || at < band.until) {
      return state;
    }

    return {
      ...state,
      phase: "gameOver",
      band: null,
      beatsBest: state.best != null && state.score > state.best,
    };
  }

  if (at >= state.dealtAt + state.timeMs) {
    return timeUp(state, dealt, at);
  }

  const wrong = state.wrong && at >= state.wrong.until ? null : state.wrong;
  const moved = flamesLit({ ...state, clockAt: at }) !== flamesLit(state);

  // The same state while nothing on screen changes, so the clock's beats cost no render.
  return wrong === state.wrong && !moved
    ? state
    : { ...state, wrong, clockAt: moved ? at : state.clockAt };
}

/** Back from a pause: every time still ahead, and the run's start, move on by its length. */
function resumed(state: SoupState, at: number): SoupState {
  if (state.pausedAt === null) {
    return state;
  }

  const d = at - state.pausedAt;

  return {
    ...state,
    pausedAt: null,
    startedAt: state.startedAt + d,
    dealtAt: state.dealtAt + d,
    clockAt: state.clockAt + d,
    wrong: state.wrong && { ...state.wrong, until: state.wrong.until + d },
    band: state.band && { ...state.band, until: state.band.until + d },
  };
}

export function soupReducer(state: SoupState, action: SoupAction): SoupState {
  switch (action.type) {
    case "countdown":
      // START and play again only: a repeat click of one press starts nothing twice.
      return state.phase === "idle" || state.phase === "gameOver"
        ? {
            ...initialSoup(state.best),
            phase: "countdown",
            difficulty: action.difficulty,
          }
        : state;
    case "tick":
      return state.phase === "countdown" && state.count > 0
        ? { ...state, count: state.count - 1 }
        : state;
    case "start":
      return state.phase === "countdown"
        ? {
            ...withBowl(state, action.bowl, action.at),
            phase: "playing",
            startedAt: action.at,
          }
        : state;
    case "deal":
      return dealDue(state, action.at)
        ? withBowl(state, action.bowl, action.at)
        : state;
    case "press":
      return pressed(state, action.cell, action.at);
    case "release":
      return state.held === null ? state : { ...state, held: null };
    case "clock":
      return clocked(state, action.at);
    case "pause":
      return state.phase === "playing" && state.pausedAt === null
        ? { ...state, pausedAt: action.at }
        : state;
    case "resume":
      return resumed(state, action.at);
    case "save":
      return withSave(state, action);
    case "ready":
      return initialSoup(state.best);
  }
}
