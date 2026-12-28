"use client";

import {
  pickResult,
  type ScriptLessonState,
} from "@fluency-arcade/core/features/script/scriptLesson";
import type { ScriptTone } from "@fluency-arcade/core/packs/types";
import { useTranslations } from "next-intl";
import { useRef } from "react";

import { SpeakerIcon } from "@fluency-arcade/web-ui/components/icons/SpeakerIcon.tsx";
import { Button } from "@fluency-arcade/web-ui/components/ui/Button.tsx";

import { ChoiceButton } from "../../components/ui/ChoiceButton";
import { useChoiceKeys } from "../../game/minigames/shared/ChoiceControls";
import { PitchLine } from "./PitchLine";
import { RoundSquares } from "./RoundSquares";
import { useFocusIfLost } from "./useFocusIfLost";

import s from "./script.module.css";

/**
 * The tone drill (#1045): its rounds as squares over a big speaker that
 * plays the round's syllable again, and the tones' pitch lines to pick from
 * (tap, or keys 1 to 4). Once picked, a right pick shows teal, a wrong one
 * red with the right one teal.
 */
export function ToneDrillStep({
  state,
  tones,
  onSay,
  onAnswer,
}: {
  state: Extract<ScriptLessonState, { step: "toneDrill" }>;
  tones: readonly ScriptTone[];
  onSay: (text: string) => void;
  onAnswer: (tone: string) => void;
}) {
  const t = useTranslations();

  const rowRef = useRef<HTMLDivElement>(null);
  const syllable = state.rounds.at(state.round);
  const result = pickResult(state);
  const options = tones.map((_, i) => String(i + 1));

  // As in the letters' drill: the row takes focus first, so a second Enter on PRACTISE answers nothing unheard.
  useFocusIfLost(rowRef);
  useChoiceKeys(rowRef, syllable != null && result == null, options, onAnswer);

  if (!syllable) {
    return null;
  }

  const optionClass = (option: string) => {
    if (result == null) {
      return "";
    }

    if (option === String(syllable.tone)) {
      return s.right;
    }

    return option === state.picks.at(state.round) ? s.wrong : s.dim;
  };

  return (
    <>
      <div className={s.panel}>
        <RoundSquares state={state} />
        <Button
          className={s.listen}
          aria-label={t("script.hearSyllable")}
          onClick={() => onSay(syllable.say)}
        >
          <SpeakerIcon on className={s.listenIcon} />
        </Button>
      </div>
      <div
        ref={rowRef}
        tabIndex={-1}
        role="group"
        aria-label={t("script.tonesLabel")}
        className={s.picks}
      >
        {tones.map((tone, i) => (
          <ChoiceButton
            key={`${String(state.round)}:${tone.syllable}`}
            keyNumber={i + 1}
            className={`${s.pick} ${optionClass(String(i + 1))}`}
            aria-label={t("script.tonePick", { n: i + 1 })}
            onClick={(e) => {
              // PRACTISE sits where these appear: the second click of a double-click there must not answer unheard.
              if (e.detail > 1) {
                return;
              }

              onAnswer(String(i + 1));
            }}
          >
            <PitchLine tone={i + 1} pitch={tone.pitch} />
          </ChoiceButton>
        ))}
      </div>
    </>
  );
}
