import {
  secondsUntilNextDay,
  utcDay,
} from "@fluency-arcade/core/features/daily/daily";
import {
  setResult,
  trainingDone,
  type TrainingSet,
} from "@fluency-arcade/core/features/training/training";
import {
  newWordsMix,
  trainingMix,
} from "@fluency-arcade/core/features/training/trainingMix";
import { loadPack, packItems } from "@fluency-arcade/core/packs/index";
import { and, eq, sql } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";

import { readPremium } from "@/features/premium/server/data/premium";
import { readAnsweredIds } from "@/features/study/server/data/answered";
import { readAnswerRows } from "@/features/study/server/data/due";
import { readRecentRows } from "@/features/wordbook/server/data/recentRows";
import { getDb } from "@/server/db";
import type { DuelRecord } from "@/server/duelSchema";
import { training, user } from "@/server/schema";

import type { TrainingDeps } from "../trainingOf";

import "server-only";

/** The tag on an account's cached DONE; starting a training and finishing a set update it. */
export const TRAINING_TAG = "training";

/** The account's row for a pack and UTC day. */
const rowOf = (userId: string, packId: string, day: string) =>
  and(
    eq(training.userId, userId),
    eq(training.packId, packId),
    eq(training.day, day),
  );

async function readSets(
  userId: string,
  packId: string,
  day: string,
): Promise<TrainingSet[] | null> {
  const rows = await getDb()
    .select({ sets: training.sets })
    .from(training)
    .where(rowOf(userId, packId, day));

  return rows.at(0)?.sets ?? null;
}

/** Today's sets worked out from the account's round log, the rounds of items the pack doesn't know left out. */
async function readMix(
  userId: string,
  packId: string,
  now: Date,
): Promise<TrainingSet[]> {
  const [pack, rows, recent] = await Promise.all([
    loadPack(packId),
    readAnswerRows(userId, packId),
    readRecentRows(userId, packId, now),
  ]);
  const known = new Set(packItems(pack).map((i) => i.id));

  return trainingMix({
    pack,
    rows: rows.filter((r) => known.has(r.itemId)),
    recent: recent.filter((r) => known.has(r.itemId)),
    now,
  });
}

/** The real reads and write behind `trainingOf` and `startTrainingOf`. */
export const trainingDeps: TrainingDeps = {
  readSets,
  readTrained: async (userId) => {
    const rows = await getDb()
      .select({ day: training.day })
      .from(training)
      .where(eq(training.userId, userId))
      .limit(1);

    return rows.length > 0;
  },
  readPremium,
  readMix,
  readNewWords: async (userId, packId, level) => {
    const [pack, answered] = await Promise.all([
      loadPack(packId),
      readAnsweredIds(userId, packId),
    ]);

    return newWordsMix(pack, answered, level);
  },
  keep: async (userId, packId, { day, sets }, onlyFirst) => {
    const db = getDb();

    if (!onlyFirst) {
      await db
        .insert(training)
        .values({ userId, packId, day, sets })
        .onConflictDoNothing();

      return;
    }

    // One transaction, holding the account's row, so two first trainings
    // started at once (in two packs) can't both find none.
    await db.batch([
      db
        .select({ id: user.id })
        .from(user)
        .where(eq(user.id, userId))
        .for("update"),
      db
        .insert(training)
        .select(
          sql`select ${userId}, ${packId}, ${day}::date, ${JSON.stringify(sets)}::jsonb
            where not exists (select 1 from ${training} where ${training.userId} = ${userId})`,
        )
        .onConflictDoNothing(),
    ]);
  },
};

/** Whether the account has finished today's training in this pack, cached in this browser's router until the next UTC day. */
export async function loadTrainingDone(
  userId: string,
  packId: string,
): Promise<boolean> {
  "use cache: private";
  const now = new Date();
  const seconds = secondsUntilNextDay(now);

  cacheLife({ stale: seconds, revalidate: seconds, expire: seconds });
  cacheTag(TRAINING_TAG);

  return trainingDone((await readSets(userId, packId, utcDay(now))) ?? []);
}

/**
 * The write that finishes the set of a training this duel played, for the
 * duel's own transaction; null when it finishes none. The set keeps its first
 * result, and the day it was dealt, though it may be over by now.
 */
export async function finishedSet(userId: string, d: DuelRecord) {
  if (!d.training) {
    return null;
  }

  const { day, set: place } = d.training;
  const set = (await readSets(userId, d.packId, day))?.at(place);
  const right =
    set &&
    setResult(set, {
      game: d.minigameId,
      direction: d.direction,
      rounds: d.rounds,
    });

  if (!right) {
    return null;
  }

  const write = getDb()
    .update(training)
    .set({
      sets: sql`jsonb_set(${training.sets}, array[${String(place)}, 'right'], ${JSON.stringify(right)}::jsonb)`,
    })
    .where(
      and(
        rowOf(userId, d.packId, day),
        sql`${training.sets} #> array[${String(place)}, 'right'] = 'null'::jsonb`,
      ),
    );

  // In an object: a query returned on its own would run as it is awaited.
  return { write };
}
