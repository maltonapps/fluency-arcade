/**
 * How a story game is kept (#594): as a solo duel's record with mode
 * `story`, its difficulty in `minigameId` (`story-easy` and so on) and its
 * scene. Its `stageReached` is the YOU lines it got through with a heart
 * left, so a scene is cleared once a game got through all of them. Plain
 * functions, shared by the apps and the server's check.
 */
import { STORY_DIFFICULTIES, STORY_GAME_IDS } from "../../config/game.ts";
import type { DuelState } from "../../game/duel.ts";
import type { PromptKind } from "../../game/types.ts";
import { findItem } from "../../packs/index.ts";
import type { LanguagePack, Scene } from "../../packs/types.ts";
import { duelRecordOf } from "../duel/duelRecord.ts";
import { lineOfPrompt } from "./scenes.ts";
import type { StoryDifficulty } from "./storyRounds.ts";

/** The YOU lines a game got through: every line played, but the one its last heart broke on. */
export const linesThrough = (
  state: Pick<DuelState, "rounds" | "hearts">,
): number => state.rounds.length - (state.hearts.you === 0 ? 1 : 0);

/** The prompt kind a story difficulty's rounds count under in word history, as its game's do. */
const storyKind = (difficulty: StoryDifficulty): PromptKind =>
  difficulty === "hard" ? "toTarget" : "gap";

/** The id a story game's duel is kept under, one per difficulty. */
export type StoryGameId = (typeof STORY_GAME_IDS)[StoryDifficulty];

/** Whether a kept duel's `minigameId` is a story game's. */
export const isStoryGameId = (id: string): id is StoryGameId =>
  Object.values(STORY_GAME_IDS).some((s) => s === id);

/** The story difficulty a kept duel's `minigameId` names; undefined for any other game. */
const storyDifficultyOf = (minigameId: string): StoryDifficulty | undefined =>
  STORY_DIFFICULTIES.find((d) => STORY_GAME_IDS[d] === minigameId);

/**
 * A finished or abandoned story game as it is sent to word history. Each
 * line's round counts against every item it uses (`Round.lineItems`), or its
 * gapped item at Medium, staged by its YOU line (from 1).
 */
export function storyRecordOf(
  id: string,
  meta: { packId: string; sceneId: string; difficulty: StoryDifficulty },
  state: Pick<DuelState, "score" | "stage" | "startedAt" | "rounds" | "hearts">,
  endedAt: number,
) {
  const rounds = state.rounds.flatMap((p, i) =>
    (p.round.lineItems ?? [p.round.itemId]).map((itemId) => ({
      ...p,
      round: { ...p.round, itemId },
      stage: i + 1,
    })),
  );
  const base = duelRecordOf(
    id,
    {
      packId: meta.packId,
      minigameId: STORY_GAME_IDS[meta.difficulty],
      direction: null,
    },
    { ...state, rounds, stage: Math.max(1, linesThrough(state)) },
    endedAt,
  );

  return {
    ...base,
    mode: "story" as const,
    sceneId: meta.sceneId,
  };
}

/** The parts of a kept story duel its check reads. */
export interface StoryRunCheck {
  minigameId: string;
  stageReached: number;
  rounds: readonly {
    itemId: string;
    promptId: string;
    promptKind: PromptKind;
    outcome: string;
    stage: number;
  }[];
}

/**
 * Whether a sent story duel has a story game's shape, whatever its scene:
 * every round of its difficulty's prompt kind, its lines played from the
 * first with none left out, and its lines got through what its misses give,
 * with `hearts` to start.
 */
function isStoryShape(run: StoryRunCheck, hearts: number): boolean {
  const difficulty = storyDifficultyOf(run.minigameId);

  if (!difficulty) {
    return false;
  }

  const lines = new Set(run.rounds.map((r) => r.stage));
  const played = lines.size;
  const missed = new Set(
    run.rounds.filter((r) => r.outcome !== "correct").map((r) => r.stage),
  ).size;
  const through = played - (missed >= hearts ? 1 : 0);

  return (
    run.rounds.every((r) => r.promptKind === storyKind(difficulty)) &&
    // Lines are played in order from the first, so the stages are 1 to `played`.
    [...lines].every((stage) => stage >= 1 && stage <= played) &&
    missed <= hearts &&
    run.stageReached === through
  );
}

/**
 * Whether a sent story duel is one this scene could have dealt: a story
 * game's shape, each round a YOU line of the scene, in order, under an item
 * the line uses.
 */
export function isStoryRun(
  run: StoryRunCheck,
  scene: Scene,
  hearts: number,
): boolean {
  const you = scene.lines.flatMap((line, i) =>
    line.speaker === "you" ? [{ line, promptId: `${scene.id}.${i + 1}` }] : [],
  );

  return (
    isStoryShape(run, hearts) &&
    run.rounds.every((r) => {
      const at = you.at(r.stage - 1);

      return (
        at?.promptId === r.promptId &&
        at.line.items.some((tag) => tag.id === r.itemId)
      );
    })
  );
}

/** The line of the scene a round's prompt names, counted from 1 (`cafe.2` is 2); 0 when it names none. */
function lineNumber(promptId: string, sceneId: string): number {
  const line = lineOfPrompt(promptId) + 1;

  return Number.isInteger(line) && line > 0 && promptId === `${sceneId}.${line}`
    ? line
    : 0;
}

/**
 * Whether a story duel sent late (#1485) can be a game of the scene it names.
 * The scene may have changed or gone since it was played, so its lines aren't
 * compared with today's: only that it has a story game's shape, each stage
 * names one numbered line after the stage before's, and its items are the
 * pack's, retired ones included.
 */
export function isLateStoryRun(
  run: StoryRunCheck,
  pack: LanguagePack,
  sceneId: string,
  hearts: number,
): boolean {
  const lineOf = new Map(
    run.rounds.map((r) => [r.stage, lineNumber(r.promptId, sceneId)]),
  );

  return (
    isStoryShape(run, hearts) &&
    run.rounds.every((r) => {
      const line = lineNumber(r.promptId, sceneId);

      return (
        line === lineOf.get(r.stage) &&
        line > (lineOf.get(r.stage - 1) ?? 0) &&
        findItem(pack, r.itemId) !== undefined
      );
    })
  );
}

/**
 * The hardest difficulty a scene was cleared at, from its kept games (their
 * `minigameId` and `stageReached`): one that got through all `lines` YOU
 * lines. Null when none has yet.
 */
export function clearedDifficulty(
  games: readonly { minigameId: string; stageReached: number }[],
  lines: number,
): StoryDifficulty | null {
  const cleared = new Set(
    games
      .filter((g) => g.stageReached >= lines)
      .map((g) => storyDifficultyOf(g.minigameId)),
  );

  return STORY_DIFFICULTIES.findLast((d) => cleared.has(d)) ?? null;
}
