import {
  type LessonsDone,
  lessonsDoneOf,
} from "@fluency-arcade/core/features/lessons/lessonsDone";
import { and, eq } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";

import { getDb } from "@/server/db";
import { lessonDone } from "@/server/schema";

import { lessonRows } from "../lessonRows";

import "server-only";

/** The tag on an account's cached done lessons; adding lessons updates it. */
export const LESSONS_TAG = "lessons";

/** The word lessons the account has done in a pack (#1480), cached in this browser's router until `LESSONS_TAG` is updated. */
export async function loadLessonsDone(
  userId: string,
  packId: string,
): Promise<LessonsDone> {
  "use cache: private";
  cacheLife("minutes");
  cacheTag(LESSONS_TAG);

  const rows = await getDb()
    .select({ topic: lessonDone.topic, lesson: lessonDone.lesson })
    .from(lessonDone)
    .where(and(eq(lessonDone.userId, userId), eq(lessonDone.packId, packId)));
  const byTopic = Map.groupBy(rows, (r) => r.topic);

  return lessonsDoneOf(
    Object.fromEntries(
      [...byTopic].map(([topic, done]) => [topic, done.map((r) => r.lesson)]),
    ),
  );
}

/** Adds the lessons sent for a pack to those the account has done; one already there stays as it is. */
export async function writeLessonsDone(
  userId: string,
  packId: unknown,
  done: unknown,
): Promise<void> {
  const rows = lessonRows(userId, packId, done);

  if (rows.length > 0) {
    await getDb().insert(lessonDone).values(rows).onConflictDoNothing();
  }
}
