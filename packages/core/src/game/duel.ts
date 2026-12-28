/**
 * Pure duel state machine shared by every minigame.
 *
 * Outcomes are expressed as "whose heart broke" rather than "was the answer
 * right" (ADR 0002).
 */
import { fuseForStage, RULES } from "../config/game.ts";
import {
  NOT_SAVED_YET,
  type SaveAction,
  type SavedGame,
  withSave,
} from "../features/duel/gameSave.ts";
import type { AnimatingPair } from "./matchBoard.ts";
import type { RoundMinigameId } from "./minigames/shared/ids.ts";
import { resolveRound } from "./resolveRound.ts";
import type {
  LangText,
  Miss,
  Outcome,
  Phase,
  PlayedRound,
  ReadyAction,
  Reason,
  Round,
  Side,
} from "./types.ts";

export interface DuelState extends SavedGame {
  phase: Phase;
  stage: number;
  score: number;
  combo: number;
  /** The account's best score; null for a guest, who has none (ADR 0008). */
  best: number | null;
  /** A practice duel: only missed items, and no best score is kept or shown. */
  practice: boolean;
  /** A daily challenge: how many items it asks. The duel ends once all are asked, and keeps no best score. Null otherwise. */
  dailyTotal: number | null;
  /**
   * A story game (#594): how many YOU lines its scene has. It plays them in
   * order and ends after the last or out of hearts, and keeps no best score.
   * Null otherwise.
   */
  storyLines: number | null;
  /**
   * One set of a daily training (#1436): the words it asks. It ends once each
   * is settled (`asksAll`), breaks no heart of yours, has no stages and keeps
   * no best score. Null otherwise.
   */
  training: readonly string[] | null;
  /** The duel's minigame, whose fuse it plays at (`FUSE`). */
  minigame: RoundMinigameId;
  /**
   * Ids of items whose last outcome for this duel's prompt kind was a miss,
   * still open for a comeback this duel. Null for a guest, who gets none.
   */
  lastMissed: string[] | null;
  hearts: Record<Side, number>;
  maxHearts: number;
  fuseMs: number;
  round: Round;
  /** The latest outcome. On a Matching pairs board that goes on, it stays while playing until its pair stops animating. */
  outcome: Outcome | null;
  /** Matching pairs: the pairs still animating, oldest first. Their tiles can't be picked. */
  animating: AnimatingPair[];
  /** `fxKey` of the heart of yours whose break is still showing; 0 for none. A later right pair doesn't cut it short. */
  hurtKey: number;
  /** Increments on every outcome; components key effects on it. */
  fxKey: number;
  /** Beats left in the countdown; 0 shows GO. */
  count: number;
  /** Every round played this duel, oldest first: the round log, and the review list's source. */
  rounds: PlayedRound[];
  /** Controller clock (ms) when the first prompt showed, and when the current one did. */
  startedAt: number;
  roundShownAt: number;
  /**
   * The seed a game's scene deals its cast from (view only): 0 for the first
   * duel, then the last duel's `startedAt` from the next countdown on, so the
   * ready screen and countdown show the cast that plays.
   */
  castSeed: number;
  /** Listening: whether the round's word has been spoken once; its fuse waits until then. True for every other round. */
  promptSpoken: boolean;
}

/**
 * Timed actions carry `at`, the controller's clock in ms (performance.now in
 * solo), so the reducer stays pure.
 */

export type DuelAction =
  | { type: "loadBest"; best: number | null }
  | { type: "loadLastMissed"; itemIds: string[] | null }
  | { type: "countdown" }
  | { type: "tick" }
  /** The fuse comes from the duel's game (or the round's own) and stage. */
  | { type: "start"; round: Round; at: number }
  /**
   * `round` is Matching pairs' round for the pair the player chose. A pairing
   * leaves a board that goes on playing.
   */
  | {
      type: "resolve";
      loser: Side;
      reason: Reason;
      given?: string;
      at: number;
      round?: Round;
    }
  /** Matching pairs: this animating pair is over. */
  | { type: "pairDone"; key: number }
  | { type: "gameOver" }
  /** Listening: the round's word has been spoken for the first time, so its fuse starts. */
  | { type: "spoken" }
  | { type: "next"; round: Round; at: number }
  | SaveAction
  | ReadyAction;

/** A score as the HUD and the best plates show it: four digits, zero-padded. */
export const padScore = (score: number) => String(score).padStart(4, "0");

/** The points a right answer scored as the player sees them: its own, and the stage bonus when it clears a stage. */
export const scoredPoints = ({
  points,
  stageCleared,
}: Pick<Outcome, "points" | "stageCleared">) =>
  points + (stageCleared ? RULES.stageBonus : 0);

/** The rounds the player lost, for the review list at game over. */
export function missesOf(rounds: PlayedRound[]): Miss[] {
  return rounds.filter((r): r is Miss => r.reason !== "correct");
}

/**
 * What was asked, for a missed round's row in the review list. A gap
 * round's own prompt is the answer's sentence, and a heard sentence is what
 * was built, so their translation stands for it; a heard word whose meaning
 * was picked is itself what was asked.
 */
export function reviewAsked(
  round: Pick<Round, "gap" | "spoken" | "prompt" | "translation" | "reveal">,
): LangText | undefined {
  const answered = round.reveal.lang === round.prompt.lang;

  return round.gap || (round.spoken && answered)
    ? round.translation
    : round.prompt;
}

/** Whether a daily challenge has asked all of its items, win or lose: it counts as done. */
export function isDailyDone(state: DuelState): boolean {
  return state.dailyTotal != null && state.rounds.length >= state.dailyTotal;
}

/**
 * The items last missed once these rounds are played, oldest first: a miss
 * adds its item, a right answer takes it out. Lets play again carry on
 * without reloading word history, and tells the app which of a practice
 * duel's items are still to be answered right.
 */
export function afterRounds(
  lastMissed: readonly string[],
  rounds: readonly PlayedRound[],
): string[] {
  const missed = new Set(lastMissed);

  for (const r of rounds) {
    if (r.reason === "correct") {
      missed.delete(r.round.itemId);
    } else {
      missed.add(r.round.itemId);
    }
  }

  return [...missed];
}

/**
 * What kind of duel: a solo duel of one `minigame` (a practice duel, a
 * daily challenge, a story game or a training's set too). It must name its minigame, since its
 * fuse is that game's.
 */
export interface DuelKind {
  practice?: boolean;
  dailyTotal?: number | null;
  storyLines?: number | null;
  training?: readonly string[] | null;
  minigame: RoundMinigameId;
}

/** The fields that say what kind of duel a state is, kept across play again. */
type KindOf = Pick<
  DuelState,
  "practice" | "dailyTotal" | "storyLines" | "training" | "minigame"
>;

/** The fuse of a round dealt at this stage: the round's own (`fuse`), or its game's at NORMAL. */
export const dealtFuse = (
  minigame: RoundMinigameId,
  stage: number,
  round?: Round,
) =>
  round?.fuse
    ? fuseForStage(round.fuse.of, stage, round.fuse.difficulty)
    : fuseForStage(minigame, stage);

export function initialDuel(sample: Round, kind: DuelKind): DuelState {
  return freshDuel(sample, {
    practice: kind.practice ?? false,
    dailyTotal: kind.dailyTotal ?? null,
    storyLines: kind.storyLines ?? null,
    training: kind.training ?? null,
    minigame: kind.minigame,
  });
}

/** A duel of this kind on its ready screen; play again starts from one too. */
function freshDuel(
  sample: Round,
  { practice, dailyTotal, storyLines, training, minigame }: KindOf,
): DuelState {
  const hearts = RULES.startHearts;

  return {
    phase: "idle",
    stage: 1,
    score: 0,
    combo: 0,
    best: null,
    ...NOT_SAVED_YET,
    practice,
    dailyTotal,
    storyLines,
    training,
    minigame,
    lastMissed: null,
    hearts: { you: hearts, rival: RULES.startHearts },
    maxHearts: hearts,
    fuseMs: dealtFuse(minigame, 1, sample),
    round: sample,
    outcome: null,
    animating: [],
    hurtKey: 0,
    fxKey: 0,
    count: RULES.countdownFrom,
    rounds: [],
    startedAt: 0,
    roundShownAt: 0,
    castSeed: 0,
    promptSpoken: true,
  };
}

/** The next duel on its ready screen, carrying on the best, the missed list and the cast's seed. */
const nextDuel = (state: DuelState): DuelState => ({
  ...freshDuel(state.round, state),
  best: state.best,
  lastMissed: state.lastMissed && afterRounds(state.lastMissed, state.rounds),
  fxKey: state.fxKey,
  castSeed: state.startedAt || state.castSeed,
});

export function duelReducer(state: DuelState, action: DuelAction): DuelState {
  switch (action.type) {
    case "loadBest":
      return { ...state, best: action.best };

    case "loadLastMissed":
      return { ...state, lastMissed: action.itemIds };

    // A fresh duel waits behind the countdown; the prompt stays hidden.
    case "countdown":
      if (state.phase !== "idle" && state.phase !== "gameOver") {
        return state;
      }

      return { ...nextDuel(state), phase: "countdown" };

    // BACK: the ready screen, with the next duel's cast.
    case "ready":
      return state.phase === "idle" ? state : nextDuel(state);

    case "tick":
      if (state.phase !== "countdown" || state.count === 0) {
        return state;
      }

      return { ...state, count: state.count - 1 };

    case "start": {
      if (state.phase !== "countdown") {
        return state;
      }

      return {
        ...freshDuel(action.round, state),
        best: state.best,
        lastMissed: state.lastMissed,
        phase: "playing",
        fxKey: state.fxKey,
        fuseMs: dealtFuse(state.minigame, 1, action.round),
        startedAt: action.at,
        roundShownAt: action.at,
        castSeed: state.castSeed,
        promptSpoken: !action.round.spoken,
      };
    }

    case "resolve":
      return resolveRound(state, action);

    case "save":
      return withSave(state, action);

    case "pairDone": {
      const latest = action.key === state.fxKey;

      // The pair that ended its board, or the duel, is held with the outcome.
      if (latest && state.phase !== "playing") {
        return state;
      }

      if (!state.animating.some((a) => a.key === action.key)) {
        return state;
      }

      return {
        ...state,
        animating: state.animating.filter((a) => a.key !== action.key),
        outcome: latest ? null : state.outcome,
      };
    }

    case "spoken":
      if (state.phase !== "playing" || state.promptSpoken) {
        return state;
      }

      return { ...state, promptSpoken: true };

    case "gameOver":
      if (state.phase !== "resolving" || !state.outcome?.gameOver) {
        return state;
      }

      return { ...state, phase: "gameOver" };

    // A cleared stage takes effect with the next prompt, so the band can still
    // show the full stage bar.
    case "next": {
      if (state.phase !== "resolving" || state.outcome?.gameOver) {
        return state;
      }

      if (!state.outcome?.stageCleared) {
        return {
          ...state,
          phase: "playing",
          round: action.round,
          outcome: null,
          animating: [],
          hurtKey: 0,
          roundShownAt: action.at,
          promptSpoken: !action.round.spoken,
        };
      }

      const stage = state.stage + 1;

      return {
        ...state,
        phase: "playing",
        round: action.round,
        outcome: null,
        animating: [],
        hurtKey: 0,
        roundShownAt: action.at,
        promptSpoken: !action.round.spoken,
        stage,
        fuseMs: dealtFuse(state.minigame, stage, action.round),
        hearts: { ...state.hearts, rival: state.maxHearts },
      };
    }
  }
}
