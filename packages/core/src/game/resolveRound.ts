/**
 * Resolving a round: whose heart broke, the score and combo, a comeback, a
 * cleared stage or board, and whether the duel is over. Pure, like the rest
 * of the duel reducer (ADR 0002).
 */
import { RULES } from "../config/game.ts";
import { asksAll } from "../features/training/training.ts";
import { trainingRounds } from "../features/training/trainingDraw.ts";
import type { DuelAction, DuelState } from "./duel.ts";
import { afterPairing, type AnimatingPair, tileState } from "./matchBoard.ts";
import type { PlayedRound } from "./types.ts";

type Resolve = Omit<Extract<DuelAction, { type: "resolve" }>, "type">;

export function resolveRound(state: DuelState, action: Resolve): DuelState {
  if (state.phase !== "playing") {
    return state;
  }

  const { board } = state.round;
  // The board as it stands, whatever the round the pick was made from carried.
  const round = board
    ? { ...(action.round ?? state.round), board }
    : (action.round ?? state.round);
  const pairing = board && action.reason !== "timeout" ? action.reason : null;

  // A tile still animating, or gone, is never counted twice.
  if (board && pairing) {
    const free = (itemId: string, side: "word" | "meaning") =>
      tileState(board, state.animating, false, itemId, side) === "free";
    const meaning = board.pairs.find((p) => p.meaning.text === action.given);

    if (
      !free(round.itemId, "word") ||
      (meaning && !free(meaning.itemId, "meaning"))
    ) {
      return state;
    }
  }

  const hearts = { ...state.hearts };
  const daily = state.dailyTotal != null;
  // A daily challenge and a training's set have no hearts of yours: a miss is marked and the run goes on to its last item.
  const setRun = daily || state.training != null;

  if (!(setRun && action.loser === "you")) {
    hearts[action.loser] = Math.max(0, hearts[action.loser] - 1);
  }

  let { score, combo } = state;
  let points = 0;

  if (action.loser === "rival") {
    combo += 1;
    points = RULES.pointsPerHit * round.tier * Math.min(combo, RULES.comboCap);
    score += points;
  } else {
    combo = 0;
  }

  // One comeback per item per duel.
  const comeback =
    action.loser === "rival" && !!state.lastMissed?.includes(round.itemId);
  const lastMissed =
    comeback && state.lastMissed
      ? state.lastMissed.filter((id) => id !== round.itemId)
      : state.lastMissed;

  // A Matching pairs board is one stage: cleared when its last pair locks in, not by rival hearts.
  const boardCleared =
    round.board != null &&
    action.reason === "correct" &&
    round.board.locked.length + 1 >= round.board.pairs.length;
  // Neither has stages: no stage band, sound or cheer, and every item keeps the starting fuse.
  const stageCleared =
    !setRun && (round.board ? boardCleared : hearts.rival === 0);

  if (stageCleared) {
    score += RULES.stageBonus;
  }

  const played: PlayedRound = {
    round,
    reason: action.reason,
    given: action.given,
    answerMs:
      action.reason === "timeout"
        ? null
        : Math.max(0, action.at - state.roundShownAt),
    atMs: Math.max(0, action.at - state.startedAt),
    stage: state.stage,
  };

  const rounds = [...state.rounds, played];
  // A daily challenge ends on its last item, a story game on its last YOU line, a training's set once every word is settled.
  const total = state.dailyTotal ?? state.storyLines;
  const lastItem = state.training
    ? asksAll(state.training, state.minigame, trainingRounds(rounds))
    : total != null && rounds.length >= total;
  const gameOver = hearts.you === 0 || lastItem;
  const beatsBest =
    gameOver &&
    !state.practice &&
    !daily &&
    state.storyLines == null &&
    state.best != null &&
    score > state.best;

  const fxKey = state.fxKey + 1;
  const animating: AnimatingPair[] = pairing
    ? [
        ...state.animating,
        {
          key: fxKey,
          itemId: round.itemId,
          reason: pairing,
          given: action.given,
          points,
          doneAt: action.at + RULES.hitPauseMs,
        },
      ]
    : state.animating;
  // A board that goes on never stops taking picks: the pair is scored and logged now, and animates on its own.
  const boardGoesOn = pairing != null && !boardCleared && !gameOver;
  const hurtKey =
    action.loser === "you" ? fxKey : boardGoesOn ? state.hurtKey : 0;

  // Even the last miss is held on screen first, so the player sees the answer.
  const resolved: DuelState = {
    ...state,
    phase: "resolving",
    round,
    rounds,
    hearts,
    score,
    combo,
    beatsBest,
    lastMissed,
    outcome: {
      loser: action.loser,
      reason: action.reason,
      points,
      stageCleared,
      comeback,
      gameOver,
      given: action.given,
    },
    animating,
    hurtKey,
    fxKey,
  };

  if (!boardGoesOn || !board) {
    return resolved;
  }

  return {
    ...resolved,
    phase: "playing",
    round: afterPairing(round, board, pairing),
    roundShownAt: action.at,
  };
}
