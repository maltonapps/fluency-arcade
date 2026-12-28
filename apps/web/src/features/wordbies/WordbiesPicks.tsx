"use client";

import type { WordbiesState } from "@fluency-arcade/core/features/wordbies/wordbies";
import {
  picksFor,
  struckAnswer,
} from "@fluency-arcade/core/features/wordbies/wordbiesMatch";
import type { AnswerBy, AnswerLang } from "@fluency-arcade/core/game/types";
import { useTranslations } from "next-intl";
import { useRef } from "react";

import { ChoiceButton } from "@/components/ui/ChoiceButton";
import {
  textRoom,
  useChoiceKeys,
} from "@/game/minigames/shared/ChoiceControls";
import { FIT_STEPS_CHOICE, useFitText } from "@/lib/useFitText";

import { WordWithReading } from "@fluency-arcade/web-ui/components/LangSpan.tsx";

import { WordbiesInput } from "./WordbiesInput";

import styles from "../duel/game.module.css";
import w from "./wordbies.module.css";

/** Four blank answers while no Wordbie walks. */
const BLANK = ["", "", "", ""];

/** The answer row under the scene by ANSWER BY (#839): the input, or PICK's four answers. */
export function WordbiesAnswer({
  answerBy,
  state,
  answerLang,
  onAnswer,
}: {
  answerBy: AnswerBy;
  state: WordbiesState;
  answerLang: AnswerLang;
  /** Sends an answer; false while the stun still locks it. */
  onAnswer: (given: string) => boolean;
}) {
  return answerBy === "pick" ? (
    <WordbiesPicks state={state} answerLang={answerLang} onAnswer={onAnswer} />
  ) : (
    <WordbiesInput
      phase={state.phase}
      answerLang={answerLang}
      wrongKey={state.wrongKey}
      struck={struckAnswer(state)}
      onAnswer={onAnswer}
    />
  );
}

/**
 * PICK under the scene (#839): four answers for the Wordbie closest to
 * Stik, picked by tap or keys 1 to 4, and the next one's once it is gone.
 * A wrong pick costs a heart and clears its Wordbie (#977); its four stay
 * for the stun, the pick struck on red with LOCKED beside it and the row
 * shaking, as a wrong typed answer does, and no right one is shown.
 */
function WordbiesPicks({
  state,
  answerLang,
  onAnswer,
}: {
  state: WordbiesState;
  answerLang: AnswerLang;
  /** Sends an answer; false while the stun still locks the row. */
  onAnswer: (given: string) => boolean;
}) {
  const t = useTranslations();

  const rowRef = useRef<HTMLDivElement>(null);
  const textRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const { phase, wrongKey } = state;
  const front = picksFor(state);
  const options = front?.round.options ?? BLANK;
  const live = phase === "playing" && front != null;
  const struck = struckAnswer(state);
  const pick = (option: string) => {
    onAnswer(option);
  };

  // One shared size for the row, as a duel's choices have, measured inside
  // the buttons' padding as theirs are (#1277).
  useFitText(
    () => textRefs.current.filter((el): el is HTMLSpanElement => el != null),
    () => textRoom(textRefs.current[0]?.parentElement),
    [front?.id],
    FIT_STEPS_CHOICE,
  );
  useChoiceKeys(rowRef, live, options, pick);

  return (
    <div className={`${styles.controlStrip} ${w.strip}`}>
      <div className={w.typeRow}>
        {/* The two shakes are alike; taking turns replays it on every wrong pick. */}
        <div
          ref={rowRef}
          role="group"
          aria-label={t("wordbies.picksLabel")}
          className={`${styles.choiceRow} ${styles.choiceRowFour} ${w.picks} ${wrongKey ? (wrongKey % 2 ? w.wrong : w.wrongAgain) : ""}`}
        >
          {options.map((option, i) => (
            <ChoiceButton
              key={`${String(front?.id)}-${String(i)}`}
              textRef={(el) => {
                textRefs.current[i] = el;
              }}
              keyNumber={i + 1}
              mark={option === struck ? "wrong" : undefined}
              className={styles.choiceButton}
              lang={answerLang.code}
              dir={answerLang.dir}
              disabled={!live}
              onClick={() => pick(option)}
            >
              {front ? (
                <WordWithReading
                  text={option}
                  reading={front.round.readings?.[option]}
                />
              ) : (
                " "
              )}
            </ChoiceButton>
          ))}
        </div>
        {wrongKey > 0 && (
          <span key={`locked-${wrongKey}`} className={w.locked} role="status">
            {t("wordbies.locked")}
          </span>
        )}
      </div>
    </div>
  );
}
