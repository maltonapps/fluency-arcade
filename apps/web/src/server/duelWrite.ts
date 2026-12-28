import { FLASHCARDS_ID, RULES } from "@fluency-arcade/core/config/game";
import {
  completedDay,
  isDailyRun,
  isLateDailyRun,
  utcDay,
} from "@fluency-arcade/core/features/daily/daily";
import {
  type DuelRecord,
  duelSchema,
} from "@fluency-arcade/core/features/duel/duelSchema";
import {
  isLateStoryRun,
  isStoryGameId,
  type StoryGameId,
} from "@fluency-arcade/core/features/story/storyRecord";
import {
  answerFits,
  flashcardAsks,
  ratingFits,
} from "@fluency-arcade/core/features/study/flashcards";
import {
  isKindOf,
  MINIGAME_PROMPT_KINDS,
  type MinigameId,
  recordedDirection,
} from "@fluency-arcade/core/game/minigames/shared/ids";
import { listPacks, loadPack } from "@fluency-arcade/core/packs/index";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { sql } from "drizzle-orm";

import { rateChallenges } from "../features/challenge-rating/server/challengeRatings";
import { DAILY_TAG } from "../features/daily/server/data/daily";
import { STORY_TAG } from "../features/story/server/data/storyProgress";
import { isSceneRun } from "../features/story/server/storyCheck";
import {
  finishedSet,
  TRAINING_TAG,
} from "../features/training/server/data/training";
import { WORDBOOK_TAG } from "../features/wordbook/server/wordbookPage";
import { getDb } from "./db";
import { isDuplicate } from "./dbErrors";
import { addItemStats } from "./itemStats";
import {
  namesPrompt,
  type PackPrompts,
  packPrompts,
  phraseOptions,
} from "./roundPrompt";
import { dailyStreak, duel, roundResult } from "./schema";

import "server-only";

type RoundRecord = DuelRecord["rounds"][number];
/** A kept duel of a minigame or a flashcard session: a story game's has its own check (`isStoryDuel`). */
type MinigameDuel = DuelRecord & {
  minigameId: Exclude<DuelRecord["minigameId"], StoryGameId>;
};

const lookups = new WeakMap<LanguagePack, PackPrompts>();

/** The pack's prompts, retired ones included (ids are never reused). */
function lookup(pack: LanguagePack): PackPrompts {
  let found = lookups.get(pack);

  if (!found) {
    found = packPrompts(pack);
    lookups.set(pack, found);
  }

  return found;
}

/**
 * Whether the round's prompt kind is one the duel asks: a minigame with a
 * direction asks every round that way, one without never does, and a
 * flashcard session asks its direction's word kind, or either under BOTH.
 */
function asksKind(d: MinigameDuel, r: RoundRecord): boolean {
  if (d.minigameId === FLASHCARDS_ID) {
    return flashcardAsks(d.direction, r.promptKind);
  }

  const kinds: readonly string[] = MINIGAME_PROMPT_KINDS[d.minigameId];

  return (
    kinds.includes(r.promptKind) &&
    isKindOf(d.minigameId, d.direction, r.promptKind)
  );
}

/** Whether the round names a real item and prompt of the pack that this duel can ask, rated if and only if it is a flashcard. */
function isValidRound(
  d: MinigameDuel,
  pack: LanguagePack,
  r: RoundRecord,
): boolean {
  if (!asksKind(d, r) || !ratingFits(d.minigameId, r)) {
    return false;
  }

  return (
    r.stage <= d.stageReached &&
    isTimed(d, r) &&
    namesPrompt(lookup(pack), r, phraseOptions(d))
  );
}

/** Whether the round falls inside the duel, and has an answer and its time exactly when it didn't time out (`answerFits`). */
const isTimed = (d: DuelRecord, r: RoundRecord): boolean =>
  r.atMs <= d.durationMs && answerFits(d.minigameId, r);

/** A story game (#594): mode `story`, a story id and a scene together, with no direction or day, and rounds its scene could have dealt, or once could have if it was sent late (#1485). */
async function isStoryDuel(
  d: DuelRecord & { sceneId: string },
): Promise<boolean> {
  return (
    d.direction === null &&
    !d.daily &&
    d.rounds.every((r) => isTimed(d, r)) &&
    (d.agoMs == null
      ? await isSceneRun(d)
      : isLateStoryRun(
          d,
          await loadPack(d.packId),
          d.sceneId,
          RULES.startHearts,
        ))
  );
}

/** The parts of a duel the daily checks look at; a daily challenge is always a minigame's. */
const runOf = (d: DuelRecord, minigameId: MinigameId) => ({
  minigameId,
  promptKinds: d.rounds.map((r) => r.promptKind),
  itemIds: d.rounds.map((r) => r.itemId),
});

async function parseDuel(input: unknown): Promise<DuelRecord | null> {
  const parsed = duelSchema.safeParse(input);

  if (!parsed.success) {
    return null;
  }

  const { minigameId, direction, mode, sceneId } = parsed.data;

  if (!listPacks().some((p) => p.id === parsed.data.packId)) {
    return null;
  }

  // A story game names its scene, and no other duel does.
  if (isStoryGameId(minigameId) || mode === "story" || sceneId != null) {
    return isStoryGameId(minigameId) &&
      mode === "story" &&
      sceneId != null &&
      (await isStoryDuel({ ...parsed.data, sceneId }))
      ? parsed.data
      : null;
  }

  const d = {
    ...parsed.data,
    minigameId,
    direction:
      minigameId === FLASHCARDS_ID
        ? direction
        : recordedDirection(minigameId, direction),
  };

  const pack = await loadPack(d.packId);

  if (!d.rounds.every((r) => isValidRound(d, pack, r))) {
    return null;
  }

  if (!d.daily) {
    return d;
  }

  if (d.minigameId === FLASHCARDS_ID) {
    return null;
  }

  const run = runOf(d, d.minigameId);

  return (
    d.agoMs == null ? isDailyRun(run, pack, d.daily.day) : isLateDailyRun(run)
  )
    ? d
    : null;
}

/**
 * The streak write for completing `day`: one more after yesterday, unchanged
 * on a second completion that day, else back to 1. A daily sent late (#1476)
 * can come before the last day: the day just before the run adds one to it,
 * any other changes nothing. `streakAfter`
 * (`packages/core/src/features/daily/daily.ts`) is the same rule, tested on the
 * same cases; every expression here reads the row as it was before the write.
 */
function keepStreak(userId: string, packId: string, day: string) {
  const next = sql`case when excluded.last_day = ${dailyStreak.lastDay} + 1 then ${dailyStreak.current} + 1
    when excluded.last_day > ${dailyStreak.lastDay} then 1
    when excluded.last_day = ${dailyStreak.lastDay} - ${dailyStreak.current} then ${dailyStreak.current} + 1
    else ${dailyStreak.current} end`;

  return getDb()
    .insert(dailyStreak)
    .values({ userId, packId, lastDay: day, current: 1, best: 1 })
    .onConflictDoUpdate({
      target: [dailyStreak.userId, dailyStreak.packId],
      set: {
        lastDay: sql`greatest(${dailyStreak.lastDay}, excluded.last_day)`,
        current: next,
        best: sql`greatest(${dailyStreak.best}, ${next})`,
      },
    });
}

/**
 * Write a finished or abandoned duel to an account's word history: the duel,
 * its round log, item stats and challenge ratings, in one transaction. The
 * one write behind the web's server action and the mobile app's route.
 * Answers the cache tags its rows changed: none for a duel that doesn't match
 * the pack or was sent before, which isn't kept.
 */
export async function writeDuel(
  userId: string,
  input: unknown,
): Promise<string[]> {
  const d = await parseDuel(input);

  if (!d) {
    return [];
  }

  // Times come from the server's clock; an app only sends offsets, and how long ago a late game ended.
  const endedAt = new Date(Date.now() - (d.agoMs ?? 0));
  const startedAt = new Date(endedAt.getTime() - d.durationMs);
  const rounds = d.rounds.map((r) => ({
    r,
    at: new Date(startedAt.getTime() + r.atMs),
  }));
  const db = getDb();
  const [pack, finished] = await Promise.all([
    loadPack(d.packId),
    finishedSet(userId, d),
  ]);
  // A daily challenge counts once all of its items were asked, win or lose,
  // and only if it ended on the day it was dealt (a run that crossed midnight is kept as plain history).
  const today = utcDay(endedAt);
  const countedDay =
    d.daily && d.minigameId !== FLASHCARDS_ID && !isStoryGameId(d.minigameId)
      ? completedDay(
          { ...runOf(d, d.minigameId), day: d.daily.day },
          pack,
          today,
        )
      : null;

  try {
    // neon-http runs a batch as one transaction. A duel id sent before fails
    // the insert, so the batch rolls back and nothing is counted twice.
    await db.batch([
      db.insert(duel).values({
        id: d.id,
        userId,
        packId: d.packId,
        minigameId: d.minigameId,
        direction: d.direction,
        mode: d.mode,
        score: d.score,
        stageReached: d.stageReached,
        rounds: d.rounds.length,
        startedAt,
        endedAt,
        sceneId: d.sceneId ?? null,
        answerBy: d.answerBy ?? null,
      }),
      db.insert(roundResult).values(
        rounds.map(({ r, at }) => ({
          duelId: d.id,
          userId,
          packId: d.packId,
          itemId: r.itemId,
          promptId: r.promptId,
          promptKind: r.promptKind,
          outcome: r.outcome,
          given: r.given,
          answerMs: r.answerMs,
          stage: r.stage,
          at,
          rating: r.rating ?? null,
        })),
      ),
      addItemStats(userId, d.packId, rounds),
      // A flashcard is rated by the player, not answered, so it moves no challenge rating.
      ...(d.minigameId === FLASHCARDS_ID ? [] : rateChallenges(pack, d.rounds)),
      ...(countedDay ? [keepStreak(userId, d.packId, countedDay)] : []),
      ...(finished ? [finished.write] : []),
    ]);
  } catch (error) {
    if (isDuplicate(error)) {
      return [];
    }

    throw error;
  }

  // New answers change the Wordbook, a daily run counted changes the streak, a training's set what is left of it, and a story game the scenes cleared.
  return [
    WORDBOOK_TAG,
    ...(countedDay ? [DAILY_TAG] : []),
    ...(finished ? [TRAINING_TAG] : []),
    ...(d.sceneId == null ? [] : [STORY_TAG]),
  ];
}
