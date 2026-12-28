"use client";

import type { Topic } from "@fluency-arcade/core/packs/topics";
import type { WordItem } from "@fluency-arcade/core/packs/types";
import { useTranslations } from "next-intl";

import { packVars } from "@fluency-arcade/web-ui/components/packVars.ts";

import { useChosenPack } from "../language/ChosenPack";
import { LessonBar } from "./LessonBar";
import { LessonDone } from "./LessonDone";
import { LessonDrill } from "./LessonDrill";
import { MeetWords } from "./MeetWords";
import { useLesson } from "./useLesson";

import n from "../../components/nav.module.css";
import styles from "../duel/game.module.css";
import c from "./lessons.module.css";

/**
 * A word lesson (#1299): one bar over its three steps, MEET 5 WORDS, the
 * drill and LESSON DONE. `lesson` is its number in the topic, from 1, of
 * `of`. The page keys it by its address, so another lesson starts from its
 * own first step.
 */
export function Lesson({
  topic,
  lesson,
  of,
  words,
  notes,
}: {
  topic: Topic;
  lesson: number;
  of: number;
  words: WordItem[];
  notes: Partial<Record<string, string>>;
}) {
  const t = useTranslations();
  const pack = useChosenPack();
  const { state, start, pick, next, again } = useLesson(
    pack,
    topic,
    lesson,
    words,
  );

  return (
    <div className={`${styles.page} ${n.menuScale}`} style={packVars(pack)}>
      <div className={n.screen}>
        <LessonBar
          lesson={{ name: t(`topics.names.${topic}`), n: lesson, of }}
        />
        <main className={c.main}>
          {state.step === "meet" && (
            <MeetWords
              pack={pack}
              words={words}
              notes={notes}
              onStart={start}
            />
          )}
          {state.step === "drill" && (
            <LessonDrill
              state={state}
              pack={pack}
              onPick={pick}
              onNext={next}
            />
          )}
          {state.step === "done" && (
            <LessonDone
              state={state}
              pack={pack}
              topic={topic}
              n={lesson}
              of={of}
              words={words}
              onAgain={again}
            />
          )}
        </main>
      </div>
    </div>
  );
}
