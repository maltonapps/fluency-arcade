import {
  type LessonsDone,
  lessonsDoneOf,
} from "@fluency-arcade/core/features/lessons/lessonsDone";
import { and, eq } from "drizzle-orm";

import { getDb } from "../../../db.ts";
import { lessonDone } from "../../../schema.ts";
import { lessonRows } from "../lessonRows.ts";

/** The word lessons the account has done in a pack (#1480), read fresh. */
export async function readLessonsDone(
  userId: string,
  packId: string,
): Promise<LessonsDone> {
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
