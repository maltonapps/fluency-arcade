"use client";

import {
  answerOf,
  type ScriptLessonState,
} from "@fluency-arcade/core/features/script/scriptLesson";
import type {
  LanguageInfo,
  ScriptLetter,
} from "@fluency-arcade/core/packs/types";
import { useTranslations } from "next-intl";
import { useRef } from "react";

import { SpeakerIcon } from "@fluency-arcade/web-ui/components/icons/SpeakerIcon.tsx";
import { Button } from "@fluency-arcade/web-ui/components/ui/Button.tsx";

import { ChoiceButton } from "../../components/ui/ChoiceButton";
import { useChoiceKeys } from "../../game/minigames/shared/ChoiceControls";
import { RoundSquares } from "./RoundSquares";
import { useFocusIfLost } from "./useFocusIfLost";

import s from "./script.module.css";

const NO_OPTIONS: string[] = [];

/**
 * A group's drill: its rounds as squares, the letter big (said on tap), and
 * four answers to pick from (tap, or keys 1 to 4): sounds, or meanings for
 * characters (#1045), whose pinyin then shows under the character once
 * picked. Once picked, a right pick shows teal; a wrong one red, with the
 * right one teal, and no strikethrough.
 */
export function DrillStep({
  state,
  language,
  canSay,
  onSay,
  onAnswer,
}: {
  state: Extract<ScriptLessonState, { step: "drill" }>;
  language: LanguageInfo;
  canSay: boolean;
  onSay: (text: string) => void;
  onAnswer: (answer: string) => void;
}) {
  const t = useTranslations();

  const rowRef = useRef<HTMLDivElement>(null);
  const round = state.rounds.at(state.round);
  const pick = state.picks.at(state.round);
  const options = round?.options ?? NO_OPTIONS;

  // The row itself takes focus as the drill opens (before `useChoiceKeys`
  // would give it to the first answer), so a second Enter on PRACTISE
  // answers nothing unseen; keys 1 to 4 still pick.
  useFocusIfLost(rowRef);
  useChoiceKeys(rowRef, round != null && pick == null, options, onAnswer);

  if (!round) {
    return null;
  }

  const optionClass = (option: string) => {
    if (pick == null) {
      return "";
    }

    if (option === answerOf(round.letter)) {
      return s.right;
    }

    return option === pick ? s.wrong : s.dim;
  };

  return (
    <>
      <div className={s.panel}>
        <RoundSquares state={state} />
        <BigLetter
          letter={round.letter}
          picked={pick != null}
          language={language}
          canSay={canSay}
          onSay={onSay}
        />
      </div>
      <div
        ref={rowRef}
        tabIndex={-1}
        role="group"
        aria-label={t(
          round.letter.meaning == null ? "script.sounds" : "script.meanings",
        )}
        className={s.picks}
      >
        {options.map((option, i) => (
          <ChoiceButton
            key={`${String(state.round)}:${option}`}
            keyNumber={i + 1}
            className={`${s.pick} ${round.letter.meaning == null ? "" : s.meaning} ${optionClass(option)}`}
            onClick={(e) => {
              // PRACTISE sits where these appear: the second click of a
              // double-click there must not answer the first round unseen.
              if (e.detail > 1) {
                return;
              }

              onAnswer(option);
            }}
          >
            {option}
          </ChoiceButton>
        ))}
      </div>
    </>
  );
}

/** The drilled letter, big, said on tap where it can be heard; a character's pinyin shows under it once picked (its line kept from the start, so nothing moves). */
function BigLetter({
  letter,
  picked,
  language,
  canSay,
  onSay,
}: {
  letter: ScriptLetter;
  picked: boolean;
  language: LanguageInfo;
  canSay: boolean;
  onSay: (text: string) => void;
}) {
  const t = useTranslations();

  const shown = (
    <>
      <span className={s.bigLetter} lang={language.code} dir={language.dir}>
        {letter.letter}
      </span>
      {letter.meaning != null && (
        <span className={`${s.reveal} ${picked ? "" : s.unseen}`}>
          {letter.sound}
        </span>
      )}
    </>
  );

  return canSay ? (
    <Button
      className={s.big}
      aria-label={t("script.sayLetter", { letter: letter.letter })}
      onClick={() => onSay(letter.say)}
    >
      <SpeakerIcon on className={s.speaker} />
      {shown}
    </Button>
  ) : (
    <span className={s.big}>{shown}</span>
  );
}
