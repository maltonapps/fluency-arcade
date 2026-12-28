"use client";

import { isWrongScript } from "@fluency-arcade/core/lib/script";
import { useTranslations } from "next-intl";
import { useId, useRef, useState } from "react";

import { TextInput } from "@/components/ui/TextInput";

import { Button } from "@fluency-arcade/web-ui/components/ui/Button.tsx";

import type { ControlsProps } from "../../types";

import styles from "@/features/duel/game.module.css";
import k from "@/features/duel/keyboard.module.css";

/** Word Strike's answer input and GO, with the wrong-keyboard hint under them. */
export function WordStrikeControls({ round, phase, onSubmit }: ControlsProps) {
  const t = useTranslations();

  const inputRef = useRef<HTMLInputElement>(null);
  const hintId = useId();
  // Answers caught on the wrong keyboard this prompt; a new prompt starts at 0.
  const [caught, setCaught] = useState({ promptId: "", tries: 0 });
  const tries = caught.promptId === round.promptId ? caught.tries : 0;
  const hinted = tries > 0 && phase === "playing";
  const { script, name: language } = round.answerLang;

  const inGame =
    phase === "countdown" || phase === "playing" || phase === "resolving";
  // Typing is allowed during the countdown so the input can hold focus, but
  // nothing submits until the round is live (and the input is cleared then).
  const editable = phase === "countdown" || phase === "playing";

  // An empty, focused input on START (the countdown) and for every new prompt.
  const freshKey =
    phase === "countdown"
      ? "countdown"
      : phase === "playing"
        ? `prompt-${round.promptId}`
        : null;

  const submitNow = () => {
    const value = inputRef.current?.value ?? "";

    if (phase !== "playing" || !value.trim()) {
      return;
    }

    // Not sent or counted: the fuse keeps burning, so it can't pause a round.
    if (isWrongScript(value, script)) {
      setCaught({ promptId: round.promptId, tries: tries + 1 });

      return;
    }

    onSubmit(value);
  };

  const onInput = () => {
    if (tries > 0 && !isWrongScript(inputRef.current?.value ?? "", script)) {
      setCaught({ promptId: round.promptId, tries: 0 });
    }
  };

  return (
    <div>
      <div className={styles.typeRow}>
        {/* The two shakes are alike; taking turns replays it on every caught answer. */}
        <span
          data-focus-field
          className={`${styles.answerField} ${hinted ? (tries % 2 ? k.shake : k.shakeAgain) : ""}`}
        >
          <TextInput
            ref={inputRef}
            label={t("inputLabel")}
            freshKey={freshKey}
            onEnter={submitNow}
            onInput={onInput}
            className={styles.answerInput}
            lang={round.answerLang.code}
            dir={round.answerLang.dir}
            placeholder={t("hintTypeIn", { language })}
            // Between rounds the input stays enabled (read-only) so it keeps
            // focus and a phone keyboard stays open for the next round.
            disabled={!inGame}
            readOnly={!editable}
            aria-describedby={hinted ? hintId : undefined}
          />
        </span>
        {/* GO is an answer control: the answer's duel sound plays, not a click. */}
        <Button
          variant="primary"
          className={styles.goldButton}
          onClick={submitNow}
          silent
          disabled={phase !== "playing"}
        >
          {t("go")}
        </Button>
      </div>
      <p id={hintId} className={k.hint} role="status">
        {hinted && t("switchKeyboard", { language })}
      </p>
    </div>
  );
}
