/**
 * The duel record an app sends to word history (ADR 0008), as the server
 * checks its shape. No database here; relative imports keep it loadable by
 * `node --test`.
 */
import {
  ANSWER_BY,
  FLASHCARDS_ID,
  HISTORY_LIMITS,
  STORY_GAME_IDS,
} from "@fluency-arcade/core/config/game";
import { RATINGS } from "@fluency-arcade/core/game/fsrs/cardOf";
import {
  MINIGAME_PROMPT_KINDS,
  type MinigameId,
} from "@fluency-arcade/core/game/minigames/shared/ids";
import { z } from "zod";

import { DIRECTIONS, OUTCOMES, PROMPT_KINDS } from "./schema.ts";
import { SENT_MODES } from "./sentMode.ts";

const MAX_SCORE = 10_000_000;
const MAX_STAGE = 1_000;
const MAX_ID_LENGTH = 100;
// Shared with core, so a record an app builds never passes them (a word lesson has no fuse, #1299).
const { maxAnswerMs: MAX_ANSWER_MS, maxDurationMs: MAX_DURATION_MS } =
  HISTORY_LIMITS;

const id = z.string().min(1).max(MAX_ID_LENGTH);
const ms = (max: number) => z.int().min(0).max(max);

const roundSchema = z.strictObject({
  itemId: id,
  promptId: id,
  promptKind: z.enum(PROMPT_KINDS),
  outcome: z.enum(OUTCOMES),
  given: z.string().max(HISTORY_LIMITS.maxGivenLength).nullable(),
  answerMs: ms(MAX_ANSWER_MS).nullable(),
  stage: z.int().min(1).max(MAX_STAGE),
  /** Ms since the duel's first prompt; the server anchors it to its own clock. */
  atMs: ms(MAX_DURATION_MS),
  /** A flashcard's rating (#764); left out or null for a game's round. */
  rating: z.enum(RATINGS).nullish(),
});

export const duelSchema = z.strictObject({
  /** Made by the browser, so a duel sent twice is only kept once. */
  id: z.uuid(),
  packId: id,
  minigameId: z.union([
    z.enum(Object.keys(MINIGAME_PROMPT_KINDS) as [MinigameId, ...MinigameId[]]),
    // A flashcard session in study mode (#764), kept as a duel.
    z.literal(FLASHCARDS_ID),
    // A story game (#594), one id per difficulty.
    z.enum(Object.values(STORY_GAME_IDS)),
  ]),
  direction: z.enum(DIRECTIONS).nullable(),
  mode: z.enum(SENT_MODES),
  score: z.int().min(0).max(MAX_SCORE),
  stageReached: z.int().min(1).max(MAX_STAGE),
  /** From the first prompt to game over or leaving. */
  durationMs: ms(MAX_DURATION_MS),
  /** Ms since the game ended, for one sent late (#1476): the server takes it off its own clock. Left out or null for a game that has just ended. */
  agoMs: ms(HISTORY_LIMITS.maxAgoMs).nullish(),
  rounds: z.array(roundSchema).min(1).max(HISTORY_LIMITS.maxRounds),
  /** Set when the duel is a daily challenge: the UTC day of the set it was dealt. */
  daily: z.strictObject({ day: z.iso.date() }).nullish(),
  /** Set when the duel is one set of a daily training (#1436): the UTC day it was dealt, and the set's place in it. */
  training: z
    .strictObject({ day: z.iso.date(), set: z.int().min(0).max(9) })
    .nullish(),
  /** Set when the duel is a story game (mode `story`): the scene it played. */
  sceneId: id.nullish(),
  /** How its answers were given (#1210); left out or null by an app that doesn't say, or a game where it doesn't apply. */
  answerBy: z.enum(ANSWER_BY).nullish(),
});

/** A duel as the browser sends it to word history (ADR 0008). */
export type DuelRecord = z.infer<typeof duelSchema>;
