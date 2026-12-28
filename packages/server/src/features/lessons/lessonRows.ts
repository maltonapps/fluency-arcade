import { lessonsDoneOf } from "@fluency-arcade/core/features/lessons/lessonsDone";
import { isPackId } from "@fluency-arcade/core/packs/index";
import { TOPICS } from "@fluency-arcade/core/packs/topics";

import type { lessonDone } from "@/server/schema";

/** The rows of done lessons the browser says an account did in a pack. An unknown pack, topic or lesson number is dropped, the rest kept. */
export function lessonRows(
  userId: string,
  packId: unknown,
  done: unknown,
): (typeof lessonDone.$inferInsert)[] {
  if (!isPackId(packId)) {
    return [];
  }

  const lessons = lessonsDoneOf(done);

  return TOPICS.flatMap((topic) =>
    (lessons[topic] ?? []).map((lesson) => ({ userId, packId, topic, lesson })),
  );
}
