"use client";

import {
  doneIn,
  type LessonsDone,
  lessonSquares,
  nextLesson,
} from "@fluency-arcade/core/features/lessons/lessonsDone";
import type { Topic } from "@fluency-arcade/core/packs/topics";
import Link from "next/link";
import { useTranslations } from "next-intl";

import { useChosenPackId } from "../language/ChosenPack";
import { TOPICS_PATH } from "./topicsPath";
import { useLessonsDone } from "./useLessonsDone";

import c from "./lessons.module.css";

const SQUARE_CLASS = { done: c.squareDone, next: c.squareNext, todo: "" };

/**
 * One topic's tile on the topics screen: its name, a lesson square per
 * lesson (done teal, the next one gold, the rest faint) and its lessons
 * done of its lessons. Pressing it opens the topic's next lesson not done,
 * or its first again once all are. The server draws it with the account's
 * done lessons, or as a new player's for a guest; those this browser holds
 * fill in once it hydrates, into room that is already there.
 */
export function TopicTile({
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
  const t = useTranslations();
  const done = useLessonsDone(useChosenPackId() ?? "", kept).done[topic];
  const count = { done: doneIn(done, lessons), of: lessons };
  const name = t(`topics.names.${topic}`);

  return (
    <Link
      href={`${TOPICS_PATH}/${topic}?n=${String(nextLesson(done, lessons))}`}
      className={c.tile}
      aria-label={t("lessons.tileAria", { topic: name, ...count })}
    >
      <span className={c.tileName}>{name}</span>
      <span className={c.tileSquares} aria-hidden="true">
        {lessonSquares(done, lessons).map((square, i) => (
          // One square per lesson, fixed while the tile is shown.
          <span key={i} className={SQUARE_CLASS[square]} />
        ))}
      </span>
      <span className={c.tileCount} aria-hidden="true">
        <span>{t("lessons.count", count)}</span>
        <span className={c.widest}>
          {t("lessons.count", { done: lessons, of: lessons })}
        </span>
      </span>
    </Link>
  );
}
