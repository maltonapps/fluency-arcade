"use client";

import {
  type LessonState,
  missedWords,
} from "@fluency-arcade/core/features/lessons/lessonDrill";
import {
  langText,
  mainMeaning,
  targetText,
} from "@fluency-arcade/core/game/types";
import type { Topic } from "@fluency-arcade/core/packs/topics";
import type { PackShell, WordItem } from "@fluency-arcade/core/packs/types";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useRef } from "react";

import {
  LangSpan,
  wordBreakStyle,
} from "@fluency-arcade/web-ui/components/LangSpan.tsx";
import {
  Button,
  buttonClass,
} from "@fluency-arcade/web-ui/components/ui/Button.tsx";

import { CrossIcon, TickIcon } from "../../components/icons/MarkIcons";
import { useFocusIfLost } from "../script-lesson/useFocusIfLost";
import { TOPICS_PATH } from "./topicsPath";

import s from "../script-lesson/script.module.css";
import c from "./lessons.module.css";

/**
 * LESSON DONE (the script lesson's done step): the five words as tiles, each
 * with its meaning and a teal tick, or a red cross for a word missed either
 * way round. NEXT LESSON (Enter) opens the topic's next lesson; on its last
 * it reads ALL TOPICS and goes to the topics screen. AGAIN replays this one
 * from MEET 5 WORDS.
 */
export function LessonDone({
  state,
  pack,
  topic,
  n,
  of,
  words,
  onAgain,
}: {
  state: LessonState;
  pack: PackShell;
  topic: Topic;
  n: number;
  of: number;
  words: readonly WordItem[];
  onAgain: () => void;
}) {
  const t = useTranslations();
  const missed = missedWords(state);
  const next = useRef<HTMLAnchorElement>(null);

  useFocusIfLost(next);

  return (
    <>
      <section className={`${s.panel} ${s.donePanel} ${c.board}`}>
        <h2 className={`${s.doneHeading} ${c.doneHeading}`}>
          {t("lessons.done")}
        </h2>
        <ul className={c.doneWords}>
          {words.map((word) => (
            <DoneWord
              key={word.id}
              pack={pack}
              word={word}
              missed={missed.has(word.id)}
            />
          ))}
        </ul>
      </section>
      <div className={c.doneFoot}>
        <Button
          variant="outlined"
          className={c.again}
          onClick={(e) => {
            // The drill's options sat where this appears: one double-click mustn't also press it.
            if (e.detail > 1) {
              return;
            }

            onAgain();
          }}
        >
          {t("script.again")}
        </Button>
        <Link
          ref={next}
          href={
            n < of ? `${TOPICS_PATH}/${topic}?n=${String(n + 1)}` : TOPICS_PATH
          }
          className={buttonClass(`${c.go} ${s.link}`, "primary", "menu")}
          onKeyDown={(e) => {
            // The Enter that moved the last round on, still held, mustn't open the next lesson.
            if (e.repeat) {
              e.preventDefault();
            }
          }}
          onClick={(e) => {
            if (e.detail > 1) {
              e.preventDefault();
            }
          }}
        >
          {t(n < of ? "lessons.next" : "lessons.allTopics")}
        </Link>
      </div>
    </>
  );
}

/** One of the lesson's words at LESSON DONE: its tick or cross, the word and its main meaning. */
function DoneWord({
  pack,
  word,
  missed,
}: {
  pack: PackShell;
  word: WordItem;
  missed: boolean;
}) {
  const t = useTranslations();
  const { target, base } = pack.meta;
  const said = targetText(target, word);

  return (
    <li className={c.doneWord}>
      <span
        className={c.mark}
        role="img"
        aria-label={t(missed ? "lessons.markMissed" : "lessons.markRight", {
          word: word.target,
        })}
      >
        {missed ? <CrossIcon /> : <TickIcon />}
      </span>
      <LangSpan
        t={said}
        className={c.doneTarget}
        style={wordBreakStyle(said)}
      />
      <LangSpan
        t={langText(base, mainMeaning(word))}
        className={c.doneMeaning}
      />
    </li>
  );
}
