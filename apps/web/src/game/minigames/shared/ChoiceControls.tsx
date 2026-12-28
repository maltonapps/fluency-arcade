"use client";

import { choiceMark } from "@fluency-arcade/core/game/minigames/shared/choiceMark";
import {
  type RefObject,
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useRef,
} from "react";

import { ChoiceButton } from "@/components/ui/ChoiceButton";
import { FIT_STEPS_CHOICE, useFitText } from "@/lib/useFitText";

import { WordWithReading } from "@fluency-arcade/web-ui/components/LangSpan.tsx";
import { numberKey } from "@fluency-arcade/web-ui/lib/keys.ts";
import { useArrowFocus } from "@fluency-arcade/web-ui/lib/useArrowFocus.ts";

import type { ControlsProps } from "../../types";

import styles from "@/features/duel/game.module.css";

const NO_OPTIONS: string[] = [];

/**
 * The keys of a choice minigame's options inside `rowRef`: number keys 1–9
 * pick one while the round is live, and the arrow keys move between them. A
 * live round with nothing focused (the last pick's option went disabled)
 * puts focus on the first option, so the arrow keys and Enter work at once.
 */
export function useChoiceKeys(
  rowRef: RefObject<HTMLElement | null>,
  live: boolean,
  options: readonly string[],
  onSubmit: (answer: string) => void,
) {
  useArrowFocus(rowRef);
  const submitFromEffect = useEffectEvent(onSubmit);

  // A layout effect, so the number keys listen from the commit that shows
  // the round: a passive effect runs after paint, and the browser may handle
  // a key pressed in between first, losing it (#1199).
  useLayoutEffect(() => {
    if (!live) {
      return;
    }

    const onKey = (e: globalThis.KeyboardEvent) => {
      const n = numberKey(e, options.length);

      if (n !== undefined) {
        submitFromEffect(options[n - 1]);
      }
    };

    window.addEventListener("keydown", onKey);

    return () => window.removeEventListener("keydown", onKey);
  }, [live, options]);

  // After paint, so a screen's own focus effect (the script lesson's row)
  // goes first; again on each new round's options.
  useEffect(() => {
    if (live && document.activeElement === document.body) {
      rowRef.current
        ?.querySelector<HTMLButtonElement>("button")
        ?.focus({ preventScroll: true });
    }
  }, [rowRef, live, options]);
}

/**
 * The picking layout shared by the choice minigames: the options in a row
 * (on a phone, two by two when there are four, one above the other when there
 * are three), picked by tap, keys 1 to 9,
 * or the arrow keys and Enter.
 */
export function ChoiceControls(props: ControlsProps) {
  const four = (props.round.options ?? NO_OPTIONS).length === 4;

  return (
    <ChoiceRow
      {...props}
      className={`${styles.choiceRow} ${four ? styles.choiceRowFour : styles.choiceRowThree}`}
    />
  );
}

/**
 * The width an option's words have inside its button's padding, less a pixel,
 * since the DOM rounds the widths it is compared with. Counting the padding
 * let a word too wide by that much break between its letters (#1261).
 */
export function textRoom(button: HTMLElement | null | undefined): number {
  if (!button) {
    return 0;
  }

  const { paddingLeft, paddingRight } = getComputedStyle(button);

  return (
    button.clientWidth - parseFloat(paddingLeft) - parseFloat(paddingRight) - 1
  );
}

/** A choice minigame's options laid out by `className`, with their keys and shared text size. */
export function ChoiceRow({
  round,
  phase,
  outcome,
  onSubmit,
  className,
  barred,
}: Omit<ControlsProps, "pack"> & {
  className: string;
  /** An option that can't be picked, greyed in its place: Red pen's fix, where one is already ringed as wrong (#1326). */
  barred?: string;
}) {
  const rowRef = useRef<HTMLDivElement>(null);
  const textRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const options = round.options ?? NO_OPTIONS;
  const live = phase === "playing";
  // Before the first round the choices stay blank so they don't give the sample away.
  const waiting = phase === "idle" || phase === "countdown";

  // One shared size for the row, so a short option doesn't look oddly large
  // next to a long one that had to shrink.
  useFitText(
    () => textRefs.current.filter((el): el is HTMLSpanElement => el != null),
    () => textRoom(textRefs.current[0]?.parentElement),
    [round.promptId],
    FIT_STEPS_CHOICE,
  );

  const pick = (option: string) => {
    if (option !== barred) {
      onSubmit(option);
    }
  };

  useChoiceKeys(rowRef, live, options, pick);

  return (
    <div ref={rowRef} className={className}>
      {options.map((option, i) => (
        <ChoiceButton
          key={`${round.promptId}-${option}`}
          textRef={(el) => {
            textRefs.current[i] = el;
          }}
          keyNumber={i + 1}
          mark={choiceMark(option, round, outcome)}
          className={`${styles.choiceButton} ${option === barred ? styles.choiceBarred : ""}`}
          lang={round.answerLang.code}
          dir={round.answerLang.dir}
          disabled={!live || option === barred}
          onClick={() => pick(option)}
        >
          {waiting ? (
            "\u00A0"
          ) : (
            <WordWithReading text={option} reading={round.readings?.[option]} />
          )}
        </ChoiceButton>
      ))}
    </div>
  );
}
