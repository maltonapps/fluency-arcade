import { shownPackId } from "@fluency-arcade/core/features/language/packCookie";
import { loadWordNotes } from "@fluency-arcade/core/packs/index";
import { type Topic, TOPICS } from "@fluency-arcade/core/packs/topics";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";

import { CourseScreen } from "@/components/CourseScreen";
import { Lesson } from "@/features/lessons/Lesson";
import { LessonSkeleton } from "@/features/lessons/LessonSkeleton";
import { OpenNextLesson } from "@/features/lessons/OpenNextLesson";
import { loadTopicLessons } from "@/features/lessons/server/data/lessons";
import { loadLessonsDone } from "@/features/lessons/server/data/lessonsDonePage";
import { TOPICS_PATH } from "@/features/lessons/topicsPath";
import { loadScreen } from "@/server/data/screen";

type Props = PageProps<"/[lang]/study/lessons/[topic]">;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations();

  return { title: t("lessons.pageTitle"), robots: { index: false } };
}

/**
 * A word lesson (#1299): `/study/lessons/<topic>?n=3` is the topic's third
 * lesson, and without `n` its next one not done. The shell is static, the
 * bar over five row blocks; the lesson streams in once the chosen pack, the
 * topic and the number are read. An unknown topic or number goes to the
 * topics screen.
 */
export default function LessonPage({ params, searchParams }: Props) {
  return (
    <Suspense fallback={<LessonSkeleton />}>
      <LessonOf params={params} searchParams={searchParams} />
    </Suspense>
  );
}

const isTopic = (v: string): v is Topic => TOPICS.some((t) => t === v);

async function LessonOf({ params, searchParams }: Props) {
  const [screen, { topic }, { n }] = await Promise.all([
    loadScreen(),
    params,
    searchParams,
  ]);
  const packId = shownPackId(screen.packId);
  const lessons = isTopic(topic) ? await loadTopicLessons(packId, topic) : [];

  if (!isTopic(topic) || lessons.length === 0) {
    redirect(TOPICS_PATH);
  }

  // No number: the next lesson not done, worked out in the browser, which may hold more than the account.
  if (n === undefined) {
    const { user } = screen.account;
    const kept = user ? await loadLessonsDone(user.id, packId) : {};

    return (
      <CourseScreen screen={screen}>
        <LessonSkeleton />
        <OpenNextLesson topic={topic} lessons={lessons.length} kept={kept} />
      </CourseScreen>
    );
  }

  const number = typeof n === "string" && /^[1-9]\d*$/.test(n) ? Number(n) : 0;
  const words = lessons.at(number - 1);

  if (number < 1 || !words) {
    redirect(TOPICS_PATH);
  }

  const notes = await loadWordNotes(packId);

  return (
    <CourseScreen screen={screen}>
      <Lesson
        // Keyed by its address: Next keeps a page's state, and another lesson starts from its own first step.
        key={`${packId}/${topic}/${String(number)}`}
        topic={topic}
        lesson={number}
        of={lessons.length}
        words={words}
        notes={Object.fromEntries(
          words.flatMap((w) => {
            const note = notes.get(w.id);

            return note == null ? [] : [[w.id, note]];
          }),
        )}
      />
    </CourseScreen>
  );
}
