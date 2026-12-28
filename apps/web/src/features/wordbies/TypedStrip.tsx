"use client";

import type { ReactNode } from "react";

import { ChoiceButton } from "@/components/ui/ChoiceButton";

import u from "@fluency-arcade/web-ui/components/ui/ui.module.css";

import styles from "../duel/game.module.css";
import k from "../duel/keyboard.module.css";
import w from "./wordbies.module.css";

const KEYS = [1, 2, 3, 4];

/**
 * The typed answer strip (#1252): its row over EASY's four blank answers,
 * unseen, so the strip keeps the pick grid's height and stepping the
 * difficulty or loading at EASY moves nothing. Below 600px a typed run
 * (`running`) gives that room back to the graveyard, where the open
 * keyboard leaves least. The switch-keyboard `hint` goes under the row.
 */
export function TypedStrip({
  running,
  hint = null,
  hintId,
  children,
}: {
  running: boolean;
  hint?: string | null;
  hintId?: string;
  children: ReactNode;
}) {
  return (
    <div
      className={`${styles.controlStrip} ${w.strip} ${running ? w.running : ""}`}
    >
      <div className={w.answerCell}>
        {children}
        <div
          className={`${styles.choiceRow} ${styles.choiceRowFour} ${w.picks} ${w.room}`}
          aria-hidden="true"
          inert
        >
          {KEYS.map((n) => (
            <ChoiceButton
              key={n}
              keyNumber={n}
              className={styles.choiceButton}
              disabled
            >
              {/* As a blank pick's text, so the four are as tall as PICK's. */}
              <span className={u.choiceText}>{"\u00a0"}</span>
            </ChoiceButton>
          ))}
        </div>
      </div>
      {hint && (
        <p id={hintId} className={k.hint} role="status">
          {hint}
        </p>
      )}
    </div>
  );
}
