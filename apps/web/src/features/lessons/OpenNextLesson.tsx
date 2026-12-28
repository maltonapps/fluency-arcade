"use client";

import {
  type LessonsDone,
  nextLesson,
} from "@fluency-arcade/core/features/lessons/lessonsDone";
import type { Topic } from "@fluency-arcade/core/packs/topics";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { useChosenPackId } from "../language/ChosenPack";
import { TOPICS_PATH } from "./topicsPath";
import { useLessonsDone } from "./useLessonsDone";

/**
 * A topic's address with no lesson number: goes on to its next lesson not
 * done. This browser may hold lessons the account hasn't yet, and holds all
 * of a guest's (#1480), so the server can't redirect there itself; the page
 * shows the lesson's skeleton until the stored lessons are read. Renders
 * nothing.
 */
export function OpenNextLesson({
  topic,
  lessons,
  kept,
}: {
  topic: Topic;
  /** How many lessons the topic has. */
  lessons: number;
  /** The account's done lessons in the pack; none for a guest. */
  kept: LessonsDone;
}) {
  const router = useRouter();
  const { done, known } = useLessonsDone(useChosenPackId() ?? "", kept);
  const next = nextLesson(done[topic], lessons);

  useEffect(() => {
    if (known) {
      router.replace(`${TOPICS_PATH}/${topic}?n=${String(next)}`);
    }
  }, [router, known, topic, next]);

  return null;
}
