import { HISTORY_LIMITS } from "../../config/game.ts";
import type { DuelState } from "../../game/duel.ts";
import type { MinigameId } from "../../game/minigames/shared/ids.ts";
import type { AnswerBy, Direction } from "../../game/types.ts";
import type { StoryGameId } from "../story/storyRecord.ts";

/**
 * How a game's answers were given, kept with its duel for stats (#1210):
 * Wordbies (kept as Word Strike) by the ANSWER BY the run was played with and
 * Dance-off by its difficulty's, typed when it has none; Multiple choice picked, Sentence
 * building built; null for a game where it doesn't apply.
 */
function answerByOf(
  minigameId: MinigameId | StoryGameId,
  chosen: AnswerBy = "type",
): AnswerBy | null {
  switch (minigameId) {
    case "word-strike":
    case "listening":
      return chosen;
    case "multiple-choice":
      return "pick";
    case "sentence-building":
      return "build";
    default:
      return null;
  }
}

/**
 * A finished or abandoned solo duel as an app sends it to the account's word
 * history (ADR 0008): the web app and the mobile app send the same shape, and
 * the server checks all of it. `id` is made by the app, so a duel sent twice
 * is kept once; times are offsets in whole ms, anchored by the server's clock.
 */
export function duelRecordOf(
  id: string,
  meta: {
    packId: string;
    minigameId: MinigameId | StoryGameId;
    direction: Direction | null;
    daily?: { day: string };
    /** The set of a daily training it plays (#1436). */
    training?: { day: string; set: number };
    /** How the run was answered, for a game with more than one way (Wordbies, Dance-off). */
    answerBy?: AnswerBy;
  },
  state: Pick<DuelState, "score" | "stage" | "startedAt" | "rounds">,
  endedAt: number,
) {
  const { daily, answerBy, ...rest } = meta;

  return {
    id,
    ...rest,
    daily,
    answerBy: answerByOf(meta.minigameId, answerBy),
    mode: "solo" as const,
    score: state.score,
    stageReached: state.stage,
    durationMs: Math.round(Math.max(0, endedAt - state.startedAt)),
    rounds: state.rounds.slice(0, HISTORY_LIMITS.maxRounds).map((p) => ({
      itemId: p.round.itemId,
      promptId: p.round.promptId,
      promptKind: p.round.promptKind,
      outcome: p.reason,
      given:
        p.reason === "timeout"
          ? null
          : (p.given ?? "").slice(0, HISTORY_LIMITS.maxGivenLength),
      answerMs: p.answerMs == null ? null : Math.round(p.answerMs),
      stage: p.stage,
      atMs: Math.round(p.atMs),
    })),
  };
}
