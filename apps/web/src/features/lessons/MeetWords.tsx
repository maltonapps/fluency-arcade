"use client";

import { lessonMeanings } from "@fluency-arcade/core/features/lessons/topicLessons";
import { langText, targetText } from "@fluency-arcade/core/game/types";
import type { PackShell, WordItem } from "@fluency-arcade/core/packs/types";
import { useTranslations } from "next-intl";
import { useRef } from "react";

import { SpeakerIcon } from "@fluency-arcade/web-ui/components/icons/SpeakerIcon.tsx";
import {
  LangSpan,
  wordBreakStyle,
} from "@fluency-arcade/web-ui/components/LangSpan.tsx";
import { Button } from "@fluency-arcade/web-ui/components/ui/Button.tsx";

import { useSayItems } from "../daily/useSayItems";
import { useFocusIfLost } from "../script-lesson/useFocusIfLost";

import u from "@fluency-arcade/web-ui/components/ui/ui.module.css";

import l from "../daily/dailyLearn.module.css";
import c from "./lessons.module.css";

/**
 * MEET 5 WORDS (the daily learn screen's list, round 60 option A): the
 * lesson's words as rows, each with its meanings, the pack's note for it
 * where it has one, and a speaker; PLAY ALL says the five in order; START
 * (Enter) begins the drill. The speakers and PLAY ALL keep their places,
 * unseen, until a voice for the language is known, so nothing moves when
 * one is; with no voice they stay unseen. Nothing is kept for this step.
 */
export function MeetWords({
  pack,
  words,
  notes,
  onStart,
}: {
  pack: PackShell;
  words: readonly WordItem[];
  /** The pack's notes for these words, by word id. */
  notes: Partial<Record<string, string>>;
  onStart: () => void;
}) {
  const t = useTranslations();
  const { saying, canSay, sayOne, sayAll } = useSayItems(words, pack);
  const start = useRef<HTMLButtonElement>(null);

  useFocusIfLost(start);

  return (
    <>
      <div className={c.meetHead}>
        <h2 className={c.heading}>{t("lessons.meet", { n: words.length })}</h2>
        <Button
          variant="outlined"
          className={`${l.playAll} ${c.playAll} ${canSay ? "" : l.unheard}`}
          onClick={sayAll}
          disabled={!canSay}
        >
          <SpeakerIcon on className={l.speakerIcon} />
          {t("daily.learn.playAll")}
        </Button>
      </div>
      <ul
        className={`${u.panel} ${l.list} ${c.words}`}
        aria-label={t("lessons.wordsLabel")}
      >
        {words.map((word) => (
          <WordRow
            key={word.id}
            pack={pack}
            word={word}
            note={notes[word.id]}
            saying={saying === word.id}
            canSay={canSay}
            onSay={() => sayOne(word.id)}
          />
        ))}
      </ul>
      <Button
        ref={start}
        variant="primary"
        size="menu"
        className={c.go}
        onKeyDown={(e) => {
          // A held Enter starts once: its repeats must not answer a round unseen.
          if (e.repeat) {
            e.preventDefault();
          }
        }}
        onClick={(e) => {
          if (e.detail > 1) {
            return;
          }

          onStart();
        }}
      >
        {t("lessons.start")}
      </Button>
    </>
  );
}

/** One word's row: the word (its reading under it), its meanings, its note where it has one, and its speaker at the end. The row being said is lit. */
function WordRow({
  pack,
  word,
  note,
  saying,
  canSay,
  onSay,
}: {
  pack: PackShell;
  word: WordItem;
  note: string | undefined;
  saying: boolean;
  canSay: boolean;
  onSay: () => void;
}) {
  const t = useTranslations();
  const { target, base } = pack.meta;
  const said = targetText(target, word);

  return (
    <li className={`${l.row} ${c.row} ${saying ? l.rowSaying : ""}`}>
      <span className={l.words}>
        <LangSpan
          t={said}
          className={`${l.target} ${c.word}`}
          style={wordBreakStyle(said)}
        />
        <LangSpan
          t={langText(base, lessonMeanings(word).join(", "))}
          className={l.meaning}
        />
        {note != null && (
          <LangSpan t={langText(base, note)} className={c.note} />
        )}
      </span>
      <Button
        variant="icon"
        className={`${l.speaker} ${c.speaker} ${canSay ? "" : l.unheard}`}
        aria-label={t("daily.learn.sayAria", { text: word.target })}
        aria-pressed={saying}
        disabled={!canSay}
        onClick={onSay}
      >
        <SpeakerIcon on className={l.speakerIcon} />
      </Button>
    </li>
  );
}
