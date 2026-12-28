"use client";

import { builtSoFar } from "@fluency-arcade/core/game/minigames/sentence-building/sentenceBuildingRounds";
import type { Outcome, Phase, Round } from "@fluency-arcade/core/game/types";
import { useTranslations } from "next-intl";
import { useRef } from "react";

import { useFitHeight } from "@/lib/useFitText";

import { wordBreakStyle } from "@fluency-arcade/web-ui/components/LangSpan.tsx";
import { Button } from "@fluency-arcade/web-ui/components/ui/Button.tsx";

import { useSentenceTiles } from "../sentence-building/useSentenceTiles";
import { ChoiceRow } from "../shared/ChoiceControls";
import { WordBank } from "../shared/WordBank";
import { UndoIcon } from "./UndoIcon";

import g from "@/features/duel/game.module.css";

import d from "./danceOff.module.css";

/** What each of Dance-off's answer rows takes (#839). */
interface DanceAnswerProps {
  round: Round;
  /** Which round this is, so each one starts empty. */
  roundNo: number;
  phase: Phase;
  outcome: Outcome | null;
  onSubmit: (answer: string) => void;
}

/** The sentence box's text sizes: 20, 17 and 14px on a phone. */
const BOX_STEPS = [1, 0.85, 0.7];

/** Four blank answers on the ready screen and in the countdown, before a round deals its own. */
const BLANK_PICKS = ["1", "2", "3", "4"];

/**
 * Dance-off's answer row by the difficulty (#1250): a word's four meanings
 * to pick from, or a sentence's tiles to build it from. Before the first
 * round it is greyed out with nothing in it.
 */
export function DanceAnswer(props: DanceAnswerProps) {
  const { round, phase, roundNo } = props;
  const waiting = phase === "idle" || phase === "countdown";

  return round.promptKind === "gap" ? (
    <DanceBuild key={waiting ? "ready" : roundNo} {...props} />
  ) : (
    <DancePicks {...props} />
  );
}

/** A word's four meanings, chosen by tap or keys 1 to 4. */
function DancePicks({ round, phase, outcome, onSubmit }: DanceAnswerProps) {
  const t = useTranslations();
  const waiting = phase === "idle" || phase === "countdown";
  const shown: Round = waiting ? { ...round, options: BLANK_PICKS } : round;

  return (
    <>
      <div
        className={d.picks}
        role="group"
        aria-label={t("listening.meaningPicksLabel")}
      >
        <ChoiceRow
          round={shown}
          phase={phase}
          outcome={outcome}
          onSubmit={onSubmit}
          className={`${g.choiceRow} ${g.choiceRowFour}`}
        />
      </div>
      {/* BUILD's tiles row, kept empty, so stepping the difficulty moves nothing on the floor. */}
      <div className={d.tiles} aria-hidden="true" />
    </>
  );
}

/**
 * The sentence as built so far in the box with UNDO in its end, which
 * takes the last word back (Backspace too), the shuffled tiles, and CHECK
 * (Enter too), which checks the order once every tile is placed.
 */
function DanceBuild({ round, phase, outcome, onSubmit }: DanceAnswerProps) {
  const t = useTranslations();
  const live = phase === "playing";
  const { placed, complete, tileRefs, checkRef, place, takeBack, check } =
    useSentenceTiles(round, live, onSubmit);
  const last = placed.at(-1);
  const boxRef = useRef<HTMLOutputElement>(null);

  // One line at the box's size, else two, shrinking only as far as they need (never under 14px on a phone).
  useFitHeight(boxRef, [placed.length], BOX_STEPS);
  const result =
    outcome && !live
      ? outcome.loser === "rival"
        ? d.fieldRight
        : `${d.fieldMissed} ${outcome.reason === "timeout" ? d.fieldLate : ""}`
      : "";

  return (
    <>
      <span className={`${d.field} ${result}`}>
        <output
          ref={boxRef}
          className={d.built}
          aria-label={t("listening.builtLabel")}
          lang={round.answerLang.code}
          dir={round.answerLang.dir}
          style={wordBreakStyle(round.answerLang)}
        >
          {builtSoFar(round, placed) || "\u00A0"}
        </output>
        <Button
          className={d.undo}
          aria-label={t("listening.undoAria")}
          aria-disabled={!live || last === undefined}
          onClick={() => {
            if (last !== undefined) {
              takeBack(last);
            }
          }}
        >
          <UndoIcon className={d.undoIcon} />
        </Button>
      </span>
      {/* CHECK, as Sentence building's: a phone has no keyboard Enter to stand in for it. */}
      <Button
        ref={checkRef}
        variant="primary"
        className={`${g.goldButton} ${d.enter}`}
        aria-disabled={!live || !complete}
        onClick={check}
      >
        {t("sentence.check")}
      </Button>
      <div className={d.tiles}>
        {phase !== "idle" && phase !== "countdown" && (
          <WordBank
            round={round}
            placed={placed}
            live={live}
            tileRefs={tileRefs}
            onPlace={place}
          />
        )}
      </div>
    </>
  );
}
