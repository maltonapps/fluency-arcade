"use client";

import type { Round } from "@fluency-arcade/core/game/types";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { useTranslations } from "next-intl";
import { useId, useRef } from "react";

import { ChoiceButton } from "@/components/ui/ChoiceButton";
import { useChoiceKeys } from "@/game/minigames/shared/ChoiceControls";

import { LangSpan } from "@fluency-arcade/web-ui/components/LangSpan.tsx";

import l from "./level.module.css";

const NO_OPTIONS: string[] = [];

/**
 * The quick check (board Lv59BDesk, third screen), the level check's or the
 * topic quick check (#996): one of the words tapped
 * at a time with four meanings, a row on a desktop (keys 1 to 4) and two by
 * two on a phone. An answer moves straight on, with no right or wrong shown.
 */
export function QuickStep({
  pack,
  state,
  onAnswer,
}: {
  pack: LanguagePack;
  state: { rounds: readonly Round[]; answered: number };
  onAnswer: (option: string) => void;
}) {
  const t = useTranslations();

  const headingId = useId();
  const rowRef = useRef<HTMLDivElement>(null);
  const round = state.rounds.at(state.answered);
  const options = round?.options ?? NO_OPTIONS;
  const of = state.rounds.length;
  const { base } = pack.meta;

  useChoiceKeys(rowRef, round != null, options, onAnswer);

  return (
    <section
      className={`${l.panel} ${l.gridPanel}`}
      aria-labelledby={headingId}
    >
      <span className={l.panelHead}>
        <h2 id={headingId} className={l.heading}>
          {t("levelCheck.quickHeading")}
        </h2>
        <span className={l.quickCount}>
          {t("levelCheck.quickCount", { n: state.answered + 1, of })}
        </span>
      </span>
      <span
        className={l.steps}
        role="img"
        aria-label={t("levelCheck.quickProgress", {
          n: state.answered + 1,
          of,
        })}
      >
        {state.rounds.map((r, i) => (
          <span
            key={r.itemId}
            className={
              i < state.answered
                ? l.stepDone
                : i === state.answered
                  ? l.stepNow
                  : undefined
            }
          />
        ))}
      </span>
      {round && (
        <span className={l.quickWord}>
          <LangSpan t={round.prompt} className={l.quickTarget} />
          <span className={l.quickLine}>{t("levelCheck.quickLine")}</span>
        </span>
      )}
      <div
        ref={rowRef}
        role="group"
        aria-label={t("levelCheck.meanings")}
        className={l.meanings}
      >
        {options.map((option, i) => (
          <ChoiceButton
            key={`${String(state.answered)}:${option}`}
            keyNumber={i + 1}
            className={l.meaning}
            keyClassName={l.meaningKey}
            lang={base.code}
            dir={base.dir}
            onClick={() => onAnswer(option)}
          >
            {option}
          </ChoiceButton>
        ))}
      </div>
    </section>
  );
}
