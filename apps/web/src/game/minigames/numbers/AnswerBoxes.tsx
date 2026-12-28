"use client";

import { printSound } from "@fluency-arcade/core/features/sound/arcadeDuelSounds";
import {
  isOpenBox,
  NUMBER_DIGITS,
  NUMBER_SEPARATOR,
  numberKindOf,
} from "@fluency-arcade/core/game/minigames/numbers/numberPrompts";
import {
  answeredDigits,
  typedDigits,
} from "@fluency-arcade/core/game/minigames/numbers/typedDigits";
import type { NumberKind } from "@fluency-arcade/core/game/types";
import type { Outcome, Phase, Round } from "@fluency-arcade/core/game/types";
import { useTranslations } from "next-intl";
import { useRef, useState } from "react";

import { TextInput } from "@/components/ui/TextInput";

import { playSound } from "@fluency-arcade/web-ui/features/sound/sound.ts";

import g from "@/features/duel/game.module.css";

import styles from "./numbers.module.css";

/** The boxes' digit slots either side of the drawn colon or slash. */
const PAIR = NUMBER_DIGITS / 2;

/**
 * Ticket office's answer, on the ticket: one real numeric `<input>`, drawn as
 * four boxes with the colon or slash between for a time or a date, or as one
 * open box for a sum, a price or a count, the same size whatever the answer
 * (round 63, `Tk63Tickets`). Digits fill left to right, the next box
 * outlined, each with the printer's quiet tick; Backspace steps back and Enter answers. Once the round is over the
 * boxes turn green, or red with what was typed, struck through on a wrong
 * answer (round 68; the ticket says what it was), and a screen-reader-only line says which. The field stays mounted
 * and editable between rounds, so it keeps focus and a phone keyboard stays
 * open (a read-only field closes Android's, #1217); what is typed then is
 * dropped, so it never leaks into the next round.
 */
export function AnswerBoxes({
  round,
  roundNo,
  phase,
  outcome,
  onSubmit,
}: {
  round: Round;
  /** Which round this is, so each one starts empty. */
  roundNo: number;
  phase: Phase;
  outcome: Outcome | null;
  onSubmit: (answer: string) => void;
}) {
  const t = useTranslations();

  const inputRef = useRef<HTMLInputElement>(null);
  const [typed, setTyped] = useState({ roundNo, digits: "" });
  const digits = typed.roundNo === roundNo ? typed.digits : "";
  const kind = numberKindOf(round);
  const live = phase === "playing";
  const result =
    outcome && !live
      ? outcome.reason === "correct"
        ? "right"
        : "wrong"
      : null;

  const onInput = () => {
    const field = inputRef.current;

    if (!field) {
      return;
    }

    if (!live) {
      field.value = digits;

      return;
    }

    const clean = typedDigits(field.value, kind);

    field.value = clean;
    // Digits always go in at the end, where the outlined box is.
    field.setSelectionRange(clean.length, clean.length);

    const sound = printSound(digits, clean);

    if (sound) {
      playSound(sound);
    }

    setTyped({ roundNo, digits: clean });
  };

  // An arrow key or a click can't move the unseen caret into the middle.
  const keepCaretAtEnd = () => {
    const field = inputRef.current;

    if (field && field.selectionStart !== field.value.length) {
      field.setSelectionRange(field.value.length, field.value.length);
    }
  };

  const submit = () => {
    if (live && digits) {
      const answered = answeredDigits(digits, kind);

      setTyped({ roundNo, digits: answered });
      onSubmit(answered);
    }
  };

  // A wrong answer's digits are struck; a time-out's half-typed ones aren't an answer.
  const struck = !live && outcome?.reason === "wrong";

  return (
    <div
      className={`${styles.answer} ${result ? styles[result] : ""} ${struck ? styles.struck : ""}`}
    >
      <span data-focus-field className={styles.field}>
        <TextInput
          ref={inputRef}
          label={t(`numbers.answerLabel.${kind}`)}
          freshKey={live ? `round-${String(roundNo)}` : null}
          onEnter={submit}
          onInput={onInput}
          onSelect={keepCaretAtEnd}
          className={styles.input}
          lang={round.answerLang.code}
          inputMode="numeric"
        />
        <Cells kind={kind} shown={digits} next={live ? digits.length : null} />
      </span>
      <ResultLine result={result} answer={round.reveal.text} />
    </div>
  );
}

/** The outcome for screen readers only: the boxes show it on screen. */
function ResultLine({
  result,
  answer,
}: {
  result: "right" | "wrong" | null;
  /** The right answer as the boxes show it, 03:45. */
  answer: string;
}) {
  const t = useTranslations();

  return (
    <span role="status" className={g.srOnly}>
      {result === "right"
        ? t("numbers.right")
        : result === "wrong"
          ? t("numbers.wrong", { answer })
          : ""}
    </span>
  );
}

/**
 * What the field is drawn as: one open box holding the digits for a sum, a
 * price or a count (a count's with × before it, how many tickets), or a box
 * per digit for a time or a date, `next` outlined. Empty, the ready screen's
 * blank ticket.
 */
export function Cells({
  kind,
  shown,
  next,
}: {
  kind: NumberKind;
  /** The digits typed. */
  shown: string;
  /** Which box the next digit goes in, or null between rounds. */
  next: number | null;
}) {
  const t = useTranslations();

  return (
    <span className={styles.cells} aria-hidden="true">
      {isOpenBox(kind) ? (
        <>
          {kind === "count" && (
            <span className={styles.times}>{t("numbers.times")}</span>
          )}
          <span
            className={`${styles.cell} ${styles.open} ${next == null ? "" : styles.next}`}
          >
            {shown}
          </span>
        </>
      ) : (
        Array.from({ length: NUMBER_DIGITS }, (_, i) => (
          <Cell
            key={i}
            digit={shown.charAt(i)}
            next={i === next}
            separator={i === PAIR - 1 ? NUMBER_SEPARATOR[kind] : null}
          />
        ))
      )}
    </span>
  );
}

/** One digit box, and the colon or slash after it when it ends the first pair. */
function Cell({
  digit,
  next,
  separator,
}: {
  digit: string;
  next: boolean;
  separator: string | null;
}) {
  return (
    <>
      <span className={`${styles.cell} ${next ? styles.next : ""}`}>
        {digit}
      </span>
      {separator && <span className={styles.separator}>{separator}</span>}
    </>
  );
}
