import { getPackShell } from "@fluency-arcade/core/packs/index";
import { type Topic, TOPICS } from "@fluency-arcade/core/packs/topics";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Redirect, useLocalSearchParams } from "expo-router";
import { Suspense } from "react";

import { Lesson } from "@/features/lessons/Lesson";
import { LessonFallback } from "@/features/lessons/LessonFallback";
import { topicLessonsQuery } from "@/features/lessons/lessonQueries";
import { topicHref } from "@/features/lessons/lessonsShown";
import { useLessonsDone } from "@/features/lessons/useLessonsDone";
import { useSettings } from "@/features/settings/SettingsProvider";
import { WideScreen } from "@/lib/WideScreen";

/**
 * A word lesson (#1342): `/study/lessons/<topic>?n=3` is the topic's third
 * lesson, and without `n` its next one not done. An unknown topic or number goes to the topics screen.
 */
export default function LessonPage() {
  const { packId } = useSettings();
  const params = useLocalSearchParams<{ topic: string; n?: string }>();
  const topic = TOPICS.find((t) => t === params.topic);

  // No language chosen yet: back to the first screen, which asks for one.
  if (packId == null) {
    return <Redirect href="/" />;
  }

  if (!topic) {
    return <Redirect href="/study/lessons" />;
  }

  return (
    <WideScreen frame="menu">
      <Suspense fallback={<LessonFallback topic={topic} />}>
        {params.n === undefined ? (
          <NextLesson packId={packId} topic={topic} />
        ) : (
          <LessonOf packId={packId} topic={topic} n={params.n} />
        )}
      </Suspense>
    </WideScreen>
  );
}

/** Goes on to the topic's next lesson not done, in this address's place, once it is known (the web's `OpenNextLesson`). */
function NextLesson({ packId, topic }: { packId: string; topic: Topic }) {
  const { data } = useSuspenseQuery(topicLessonsQuery(packId, topic));
  const shown = useLessonsDone(packId);

  return shown.opens ? (
    <Redirect href={topicHref(topic, data.lessons.length, shown)} />
  ) : (
    <LessonFallback topic={topic} />
  );
}

function LessonOf({
  packId,
  topic,
  n,
}: {
  packId: string;
  topic: Topic;
  n: string;
}) {
  const {
    data: { lessons, notes },
  } = useSuspenseQuery(topicLessonsQuery(packId, topic));
  const number = /^[1-9]\d*$/.test(n) ? Number(n) : 0;
  const words = number > 0 ? lessons.at(number - 1) : undefined;

  if (!words) {
    return <Redirect href="/study/lessons" />;
  }

  return (
    <Lesson
      // Keyed by its address: another lesson starts from its own first step.
      key={`${packId}/${topic}/${n}`}
      pack={getPackShell(packId)}
      topic={topic}
      n={number}
      of={lessons.length}
      words={words}
      notes={notes}
    />
  );
}
