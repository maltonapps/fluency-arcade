import {
  joinLessons,
  type LessonsDone,
  nextLesson,
} from "@fluency-arcade/core/features/lessons/lessonsDone";
import type { LessonsRead } from "@fluency-arcade/core/features/lessons/lessonsJson";
import type { Topic } from "@fluency-arcade/core/packs/topics";
import type { UseQueryResult } from "@tanstack/react-query";

import { awaitingRead } from "../account/readLimit.ts";

/** What LESSONS shows: the lessons done, and whether they are enough to say which is next. */
interface LessonsShown {
  done: LessonsDone;
  opens: boolean;
}

/**
 * What LESSONS shows (#1481): `done`, the account's lessons (`read`) joined
 * with those this device holds (`held`, undefined until they are read), and
 * whether a topic `opens` on its next one. That waits for an answer on its way,
 * which may have more lessons done, but never on a read that failed or has
 * no connection.
 */
export const lessonsShown = (
  held: LessonsDone | undefined,
  read: Pick<
    UseQueryResult<LessonsRead>,
    "data" | "isPending" | "failureCount" | "isPaused"
  >,
): LessonsShown => ({
  done: joinLessons(read.data?.done ?? {}, held ?? {}),
  opens: held !== undefined && !awaitingRead(read),
});

/** Where a topic's tile goes: its next lesson of `count`, or, while that isn't known, the lesson page with no number, which waits for it. */
export const topicHref = (
  topic: Topic,
  count: number,
  { done, opens }: LessonsShown,
) =>
  opens
    ? (`/study/lessons/${topic}?n=${String(nextLesson(done[topic], count))}` as const)
    : (`/study/lessons/${topic}` as const);
