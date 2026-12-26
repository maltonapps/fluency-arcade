/**
 * A Wordbies run's rules (#595): Wordbies walk in carrying words, the player
 * types translations to knock them out before they reach Stik. Plain
 * functions, the same in every app; relative imports keep it loadable by
 * `node --test`.
 */
import { RULES, WORDBIES, WORDBIES_ID } from "../../config/game.ts";
import type { PlayedRound, ReadyAction, Round } from "../../game/types.ts";
import {
  NOT_SAVED_YET,
  type SaveAction,
  type SavedGame,
  withSave,
} from "../duel/gameSave.ts";
import { answered } from "./wordbiesAnswer.ts";
import { type WordbiesMode, wordbiesMode } from "./wordbiesMode.ts";
import { resumed } from "./wordbiesPause.ts";
import { noRoom, type Room, roomFor, walkedClear } from "./wordbiesRoom.ts";
import { tagLevelAt } from "./wordbiesTags.ts";
import { waveOf, waveSize } from "./wordbiesWaves.ts";

/** One Wordbie on screen: the round it carries, when it set off and how long its walk to Stik takes. */
export interface Wordbie {
  /** Unique in the run, so the scene keeps each one's sprite. */
  id: number;
  round: Round;
  spawnAt: number;
  walkMs: number;
  /** How many tag heights its word tag sits above the lowest, so it doesn't cover a close neighbour's (`tagLevelAt`). */
  tagLevel: number;
  /**
   * Whether its tag shows its answer once knocked out or at Stik. Not with
   * PICK, which tests the player instead (#977).
   */
  showsAnswer: boolean;
  /** Whether its tag fills in the answer's letters as it nears Stik (`hintLetters`): typed on NORMAL only (#1252). */
  fillsIn: boolean;
}

/** An account's Wordbies best in a pack, from its best scores there; 0 before its first run. */
export const wordbiesBest = (
  bests: Readonly<Record<string, number>>,
): number => (Object.hasOwn(bests, WORDBIES_ID) ? bests[WORDBIES_ID] : 0);

/** When a Wordbie reaches Stik. */
export const arrivesAt = (w: Wordbie) => w.spawnAt + w.walkMs;

/** A Wordbie that just reached Stik (`at`), held there while its answer shows on a red tag. */
export interface Reached {
  wordbie: Wordbie;
  at: number;
}

/** A Wordbie just knocked out, where it stood, while its knockout frames play; `wrong` when a wrong pick cleared it, scoring nothing (#977). */
export interface Fallen extends Reached {
  wrong: boolean;
}

/** The Wordbie PICK's four answers are for (#839): the one closest to Stik; null while none walks. */
export function pickedWordbie(walking: readonly Wordbie[]): Wordbie | null {
  return walking.reduce<Wordbie | null>(
    (front, w) => (front && arrivesAt(front) <= arrivesAt(w) ? front : w),
    null,
  );
}

/**
 * "idle" is the ready screen with START; "countdown" runs 3, 2, 1, GO; a run
 * plays until the hearts run out.
 */
export type WordbiesPhase = "idle" | "countdown" | "playing" | "gameOver";

export interface WordbiesState extends SavedGame {
  phase: WordbiesPhase;
  /** How the run is played, from START's difficulty (#1252): its waves' times (`waveOf`), PICK or TYPE, and its tags' letters. */
  mode: WordbiesMode;
  /** The countdown's number; 0 is GO. */
  count: number;
  hearts: number;
  /** The wave on now, from 1; during the WAVE band, the one about to set off. */
  wave: number;
  /** Wordbies this wave has sent so far. */
  sent: number;
  /** Wordbies knocked out this wave, for the wave bar. */
  knocked: number;
  /** When the next Wordbie may set off, if the last has walked clear (`room`). */
  nextSpawnAt: number;
  /** How far apart the scene's Wordbies and tags stand, from its size (`room`); kept over play again. */
  room: Room;
  /** The WAVE band shows until this time; null when it isn't showing. */
  bandUntil: number | null;
  /** When the tab was hidden, pausing the run; null while it plays. */
  pausedAt: number | null;
  /** When the run last came back from a pause; null if it never paused. */
  resumedAt: number | null;
  /** One point for each Wordbie knocked out before its tag showed a letter (`knockoutPoints`). */
  score: number;
  /** When the run's first moment of play was, on the run clock. */
  startedAt: number;
  walking: Wordbie[];
  fallen: Fallen[];
  reached: Reached[];
  /** The run clock's last beat: the word tags show their letters as of it. */
  clockAt: number;
  /** A wrong answer locks the input until this time. */
  stunUntil: number;
  /** The last wrong answer, shown struck while it locks the input (`struckAnswer`); "" before any. */
  wrongGiven: string;
  /** Each round as word history keeps it: a knockout is right, a Wordbie that reached Stik too slow. */
  rounds: PlayedRound[];
  nextId: number;
  /** The account's best score; null for a guest, who has none (ADR 0008). */
  best: number | null;
  /** Counts each heart lost, so the heart break and Stik's wince replay. */
  hurtKey: number;
  /** Counts each wrong answer, so the input's shake replays. */
  wrongKey: number;
  /** Scoring knockouts in a row, each within `WORDBIES.comboMs` of the last; 0 after a wrong answer, a +0 knockout or a heart lost. */
  combo: number;
  /** A scoring knockout before this time carries on the combo. */
  comboUntil: number;
}

export type WordbiesAction =
  /** START, or play again after game over, played as the ready screen's difficulty sets. */
  | { type: "countdown"; mode: WordbiesMode }
  | { type: "tick" }
  /** GO: the first moment the player can type. */
  | { type: "start"; at: number }
  /** A Wordbie sets off carrying `round`, if one is due (`spawnDue`); otherwise nothing happens. */
  | { type: "spawn"; round: Round; at: number }
  /** The run clock moved on: Wordbies whose walk is over reach Stik. */
  | { type: "clock"; at: number }
  /** An answer typed and entered: `hit` is the Wordbie it knocks out (`wordbieHit`), or null when it matches none. */
  | { type: "answer"; hit: number | null; given: string; at: number }
  /** The tab was hidden: Wordbies stop and nothing arrives. */
  | { type: "pause"; at: number }
  /** The tab is visible again: every time on the run clock moves on by the pause. */
  | { type: "resume"; at: number }
  /** The scene's size changed: its walk, a Wordbie and its widest tag, in pixels (#1115). */
  | { type: "room"; walk: number; wordbie: number; tag: number }
  | SaveAction
  | ReadyAction;

/**
 * How far into its walk a Wordbie is at the run clock's last beat, from none
 * to its whole walk. A pause moves the clock and every Wordbie's set-off on by
 * its length (`resumed`), so this leaves the pause out. The scene starts a
 * Wordbie's walk this far in when it mounts, so one drawn late stands where
 * the run says, not at the right edge (#1114).
 */
export const walkedAt = (state: WordbiesState, w: Wordbie): number =>
  Math.min(w.walkMs, Math.max(0, state.clockAt - w.spawnAt));

/** Whether the run is playing and not paused. */
const live = (state: WordbiesState) =>
  state.phase === "playing" && state.pausedAt === null;

export function initialWordbies(best: number | null = null): WordbiesState {
  return {
    phase: "idle",
    mode: wordbiesMode("normal"),
    count: RULES.countdownFrom,
    hearts: WORDBIES.hearts,
    wave: 1,
    sent: 0,
    knocked: 0,
    nextSpawnAt: 0,
    room: noRoom,
    bandUntil: null,
    pausedAt: null,
    resumedAt: null,
    score: 0,
    startedAt: 0,
    walking: [],
    fallen: [],
    reached: [],
    clockAt: 0,
    stunUntil: 0,
    wrongGiven: "",
    rounds: [],
    nextId: 1,
    best,
    ...NOT_SAVED_YET,
    hurtKey: 0,
    wrongKey: 0,
    combo: 0,
    comboUntil: 0,
  };
}

/**
 * Whether a Wordbie should set off at `at`: during play, while the wave has
 * more to send and the scene has room, a spawn gap after the last one (or
 * once the WAVE band is over: the wave's first sets off then), and once the
 * last has walked clear of where it sets off.
 */
export function spawnDue(state: WordbiesState, at: number): boolean {
  return (
    live(state) &&
    state.sent < waveSize(state.wave) &&
    state.walking.length < WORDBIES.maxOnScreen &&
    at >= state.nextSpawnAt &&
    walkedClear(state.walking, state.room, at)
  );
}

/** Once the wave's last Wordbie is gone, the next wave's band shows, and that wave sets off when it ends. */
function waveCleared(state: WordbiesState, at: number): WordbiesState {
  if (
    state.phase !== "playing" ||
    state.sent < waveSize(state.wave) ||
    state.walking.length > 0
  ) {
    return state;
  }

  const bandUntil = at + WORDBIES.waveBandMs;

  return {
    ...state,
    wave: state.wave + 1,
    sent: 0,
    knocked: 0,
    bandUntil,
    nextSpawnAt: bandUntil,
  };
}

/** The run ends at 0 hearts; a score over the account's best beats it, told once it is saved (`withSave`). */
function ended(state: WordbiesState): WordbiesState {
  if (state.hearts > 0) {
    return state;
  }

  return {
    ...state,
    phase: "gameOver",
    beatsBest: state.best != null && state.score > state.best,
  };
}

/** Every Wordbie whose walk is over by `at` reaches Stik, earliest first, each taking a heart until none are left. */
function arrive(state: WordbiesState, at: number): WordbiesState {
  const arrived = state.walking
    .filter((w) => arrivesAt(w) <= at)
    // `filter` makes a new array, so `sort` leaves the run's list alone
    // (React Native's Hermes has no `toSorted`).
    .sort((a, b) => arrivesAt(a) - arrivesAt(b))
    .slice(0, state.hearts);

  if (arrived.length === 0) {
    return state;
  }

  return ended({
    ...state,
    hearts: state.hearts - arrived.length,
    walking: state.walking.filter((w) => !arrived.includes(w)),
    reached: [
      ...state.reached,
      ...arrived.map((wordbie) => ({ wordbie, at: arrivesAt(wordbie) })),
    ],
    rounds: [
      ...state.rounds,
      ...arrived.map((w) => ({
        round: w.round,
        reason: "timeout" as const,
        answerMs: null,
        atMs: arrivesAt(w) - state.startedAt,
        stage: state.wave,
      })),
    ],
    hurtKey: state.hurtKey + 1,
    combo: 0,
  });
}

/** The clock at `at`: knockouts whose frames are over and miss tags whose time is up are cleared, and Wordbies whose walk is over reach Stik. */
function clock(state: WordbiesState, at: number): WordbiesState {
  const bandOver = state.bandUntil !== null && at >= state.bandUntil;

  return waveCleared(
    arrive(
      {
        ...state,
        clockAt: at,
        fallen: state.fallen.filter((f) => at - f.at < WORDBIES.knockoutMs),
        reached: state.reached.filter((r) => at - r.at < WORDBIES.missTagMs),
        bandUntil: bandOver ? null : state.bandUntil,
      },
      at,
    ),
    at,
  );
}

/** GO: the run's clock and its first spawn start at `at`. */
const runClockFrom = (at: number) => ({
  startedAt: at,
  clockAt: at,
  nextSpawnAt: at,
});

export function wordbiesReducer(
  state: WordbiesState,
  action: WordbiesAction,
): WordbiesState {
  switch (action.type) {
    case "countdown":
      return {
        ...initialWordbies(state.best),
        room: state.room,
        mode: action.mode,
        phase: "countdown",
      };
    case "save":
      return withSave(state, action);
    case "ready":
      return state.phase === "idle"
        ? state
        : {
            ...initialWordbies(state.best),
            room: state.room,
            mode: state.mode,
          };
    // A beat or GO that lands after BACK left the countdown does nothing.
    case "tick":
    case "start":
      if (state.phase !== "countdown") {
        return state;
      }

      return action.type === "tick"
        ? { ...state, count: state.count - 1 }
        : { ...state, phase: "playing", ...runClockFrom(action.at) };

    case "spawn": {
      // A beat can read the run from before the last spawn rendered: only one that is due sets off.
      if (!spawnDue(state, action.at)) {
        return state;
      }

      const { walkMs, spawnGapMs } = waveOf(
        state.wave,
        state.mode.pace,
        state.mode.answerBy,
      );

      return {
        ...state,
        sent: state.sent + 1,
        nextSpawnAt: action.at + spawnGapMs,
        nextId: state.nextId + 1,
        walking: [
          ...state.walking,
          {
            id: state.nextId,
            round: action.round,
            spawnAt: action.at,
            walkMs,
            tagLevel: tagLevelAt(
              state.walking,
              action.at,
              walkMs,
              state.room.tagShare,
            ),
            showsAnswer: state.mode.answerBy === "type",
            fillsIn: state.mode.letters,
          },
        ],
      };
    }

    case "clock":
      return live(state) ? clock(state, action.at) : state;

    case "answer": {
      if (!live(state) || action.at < state.stunUntil) {
        return state;
      }

      const picked =
        state.mode.answerBy === "pick" ? pickedWordbie(state.walking) : null;

      return waveCleared(ended(answered(state, action, picked)), action.at);
    }

    case "pause": {
      if (!live(state)) {
        return state;
      }

      // The clock moves to the pause first: a device's clock beats only at a
      // visible change, so its last beat can be seconds old, and a Wordbie
      // redrawn after the pause would step back by that much (#1116).
      const clocked = clock(state, action.at);

      return live(clocked) ? { ...clocked, pausedAt: action.at } : clocked;
    }

    case "resume":
      return resumed(state, action.at);

    case "room": {
      const room = roomFor(action.walk, action.wordbie, action.tag);

      return room ? { ...state, room } : state;
    }

    default: {
      const unhandled: never = action;

      throw new Error(`Unknown action ${JSON.stringify(unhandled)}`);
    }
  }
}
