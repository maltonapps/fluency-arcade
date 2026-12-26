"use client";

import type { RaceState } from "@fluency-arcade/core/game/minigames/typing-race/race";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { useTranslations } from "next-intl";
import { type RefObject, useId, useLayoutEffect, useRef } from "react";

import { TextInput } from "@/components/ui/TextInput";

import { RaceWords } from "./RaceWords";
import { useRaceInput } from "./useRaceInput";

import styles from "@/features/duel/game.module.css";
import k from "@/features/duel/keyboard.module.css";

import r from "./race.module.css";

/**
 * The page of text (board A): the words wrap over a fixed number of lines,
 * and finished lines scroll up a line at a time so the current word stays on
 * the first or second line. One visually hidden input owns the keyboard; a
 * tap on the text focuses it. The text's place is empty for the countdown.
 */
export function RaceBoard({
  state,
  pack,
  onType,
  onEnter,
}: {
  state: RaceState;
  pack: LanguagePack;
  /** What the input holds and the syllable being composed; returns what the input keeps. */
  onType: (value: string, composing: string) => string;
  onEnter: () => void;
}) {
  const t = useTranslations();

  const { target } = pack.meta;
  const { phase } = state;
  const { inputRef, caught, onInput, onComposingChange, ...input } =
    useRaceInput({
      script: target.script,
      typed: state.typed,
      onType,
      onEnter,
    });
  const linesRef = useRef<HTMLSpanElement>(null);
  const currentRef = useLineScroll(linesRef, state);
  const inputId = useId();
  const hintId = useId();
  const textId = useId();

  return (
    // The page draws the focus corners for its hidden input (#872).
    <div
      data-focus-field
      className={r.page}
      role="group"
      aria-labelledby={textId}
    >
      <label htmlFor={inputId} className={r.text}>
        <span id={textId} className={styles.srOnly}>
          {t("race.textLabel")}
        </span>
        {/* No words for 3 · 2 · 1, which counts down over the scene: they come at GO, and the lines keep their height so the scene doesn't move (#1392). */}
        <span
          ref={linesRef}
          className={r.lines}
          lang={target.code}
          dir={target.dir}
        >
          {phase !== "countdown" && (
            <RaceWords state={state} currentRef={currentRef} />
          )}
        </span>
      </label>
      <TextInput
        ref={inputRef}
        id={inputId}
        label={t("race.inputLabel")}
        freshKey={phase}
        onEnter={input.onEnter}
        onInput={onInput}
        onComposingChange={onComposingChange}
        className={r.input}
        lang={target.code}
        dir={target.dir}
        // Editable in the countdown too, so the focus START gives opens a phone's
        // keyboard; the run takes no typing until GO, and GO empties the input.
        readOnly={phase !== "countdown" && phase !== "playing"}
        aria-describedby={caught > 0 ? hintId : undefined}
      />
      <p id={hintId} className={k.hint} role="status">
        {caught > 0 && t("switchKeyboard", { language: target.name })}
      </p>
    </div>
  );
}

/**
 * Keeps the current word's line as the first or second line shown: the page
 * scrolls a whole line at a time as lines are finished. Returns the ref the
 * current word takes.
 */
function useLineScroll(
  linesRef: RefObject<HTMLSpanElement | null>,
  state: RaceState,
) {
  const currentRef = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const box = linesRef.current;
    const word = currentRef.current;

    if (!box || !word) {
      return;
    }

    const lineHeight = parseFloat(getComputedStyle(box).lineHeight);
    const line = Math.floor(word.offsetTop / lineHeight);

    box.scrollTop = Math.max(0, line - 1) * lineHeight;
  }, [linesRef, state.done.length, state.words.length]);

  return currentRef;
}
