import {
  joinLessons,
  type LessonsDone,
} from "@fluency-arcade/core/features/lessons/lessonsDone";
import type { LessonsRead } from "@fluency-arcade/core/features/lessons/lessonsJson";
import type { UseQueryResult } from "@tanstack/react-query";

import { awaitingRead } from "../account/readLimit.ts";

/**
 * What LESSONS shows (#1481): `done`, the account's lessons (`read`) joined
 * with those this device holds (`held`, undefined until they are read), and
 * whether a tile `opens` its next one. A tile waits for an answer on its way,
 * which may have more lessons done, but never on a read that failed or has
 * no connection.
 */
export const lessonsShown = (
  held: LessonsDone | undefined,
  read: Pick<
    UseQueryResult<LessonsRead>,
    "data" | "isPending" | "failureCount" | "isPaused"
  >,
): { done: LessonsDone; opens: boolean } => ({
  done: joinLessons(read.data?.done ?? {}, held ?? {}),
  opens: held !== undefined && !awaitingRead(read),
});
