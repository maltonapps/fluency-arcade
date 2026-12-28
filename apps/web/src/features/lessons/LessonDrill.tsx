"use client";

import {
  type LessonRound,
  type LessonState,
  pickResult,
  squareMarks,
} from "@fluency-arcade/core/features/lessons/lessonDrill";
import {
  langText,
  mainMeaning,
  targetText,
} from "@fluency-arcade/core/game/types";
import type { PackShell, WordItem } from "@fluency-arcade/core/packs/types";
import { useTranslations } from "next-intl";
import { type RefObject, useEffect, useEffectEvent, useRef } from "react";

import { FIT_STEPS_PROMPT, useFitText } from "@/lib/useFitText";

import {
  LangSpan,
  wordBreakStyle,
} from "@fluency-arcade/web-ui/components/LangSpan.tsx";

import { ChoiceButton } from "../../components/ui/ChoiceButton";
import { useChoiceKeys } from "../../game/minigames/shared/ChoiceControls";
import { useFocusIfLost } from "../script-lesson/useFocusIfLost";

import s from "../script-lesson/script.module.css";
import c from "./lessons.module.css";

type Drill = Extract<LessonState, { step: "drill" }>;

const NO_OPTIONS: string[] = [];

const SQUARE_CLASS = {
  right: s.sqRight,
  wrong: s.sqWrong,
  now: s.sqNow,
  later: "",
};

/**
 * The drill (the script lesson's, round 71): ten round squares, the prompt
 * big on the white board (a word, then from round 6 a meaning) and the four
 * options under it, picked by tap or keys 1 to 4. A right pick turns teal;
 * a wrong one red with the right one teal, no strikethrough. The next round
 * follows after its beat, or at once on Enter.
 */
export function LessonDrill({
  state,
  pack,
  onPick,
  onNext,
}: {
  state: Drill;
  pack: PackShell;
  onPick: (wordId: string) => void;
  onNext: () => void;
}) {
  const t = useTranslations();
  const { target, base } = pack.meta;
  const rowRef = useRef<HTMLDivElement>(null);
  const round = state.rounds.at(state.round);
  const pick = state.picks.at(state.round)?.wordId;
  const judged = pickResult(state) != null;
  const ids = round?.options.map((o) => o.id) ?? NO_OPTIONS;

  // The row takes focus as the drill opens, so a second Enter on START
  // answers nothing unseen; keys 1 to 4 still pick.
  useFocusIfLost(rowRef);
  useChoiceKeys(rowRef, round != null && !judged, ids, onPick);
  useEnterToGoOn(rowRef, judged, onNext);

  if (!round) {
    return null;
  }

  const textOf = (word: WordItem) =>
    round.kind === "toBase"
      ? langText(base, mainMeaning(word))
      : targetText(target, word);
  const optionClass = (option: WordItem) => {
    if (pick == null) {
      return "";
    }

    if (option === round.word) {
      return s.right;
    }

    return option.id === pick ? s.wrong : s.dim;
  };

  return (
    <>
      <PromptBoard state={state} round={round} pack={pack} />
      <div
        ref={rowRef}
        tabIndex={-1}
        role="group"
        aria-label={t(
          round.kind === "toBase" ? "script.meanings" : "lessons.words",
        )}
        className={c.picks}
      >
        {round.options.map((option, i) => (
          <ChoiceButton
            key={`${String(state.round)}:${option.id}`}
            keyNumber={i + 1}
            className={`${s.pick} ${s.meaning} ${c.pick} ${optionClass(option)}`}
            onClick={(e) => {
              // START sits where these appear: the second click of a
              // double-click there must not answer the first round unseen.
              if (e.detail > 1) {
                return;
              }

              onPick(option.id);
            }}
          >
            <LangSpan
              t={textOf(option)}
              style={wordBreakStyle(textOf(option))}
            />
          </ChoiceButton>
        ))}
      </div>
    </>
  );
}

/** The white board: the ten round squares over the round's prompt, a word or (from round 6) a meaning, big. */
function PromptBoard({
  state,
  round,
  pack,
}: {
  state: Drill;
  round: LessonRound;
  pack: PackShell;
}) {
  const t = useTranslations();
  const { target, base } = pack.meta;
  const promptRef = useRef<HTMLSpanElement>(null);
  const squares = squareMarks(state);
  const prompt =
    round.kind === "toBase"
      ? targetText(target, round.word)
      : langText(base, mainMeaning(round.word));

  // The prompt shrinks to its box's width: the longest word is 20 letters.
  useFitText(
    () => (promptRef.current ? [promptRef.current] : []),
    () => promptRef.current?.parentElement?.clientWidth ?? 0,
    [state.round],
    FIT_STEPS_PROMPT,
  );

  return (
    <div className={`${s.panel} ${c.board}`}>
      <span
        className={s.squares}
        role="img"
        aria-label={t("script.progress", {
          // A round that came back is asked on its first asking's square.
          n: (round.again ?? state.round) + 1,
          of: squares.length,
        })}
      >
        {squares.map((mark, i) => (
          // The squares are fixed while the drill is shown.
          <span key={i} className={SQUARE_CLASS[mark]} />
        ))}
      </span>
      <span className={c.promptBox}>
        <span
          ref={promptRef}
          className={`${c.prompt} ${round.kind === "toBase" ? c.promptWord : c.promptMeaning}`}
        >
          <LangSpan t={prompt} style={wordBreakStyle(prompt)} />
        </span>
      </span>
    </div>
  );
}

/**
 * Enter moves a judged round on at once. A focused link or button outside
 * the options (BACK, the sound button) keeps its own Enter; on an option,
 * Enter moves on instead of pressing it again.
 */
function useEnterToGoOn(
  rowRef: RefObject<HTMLElement | null>,
  judged: boolean,
  onNext: () => void,
) {
  const next = useEffectEvent(onNext);

  useEffect(() => {
    if (!judged) {
      return;
    }

    const onKey = (e: KeyboardEvent) => {
      const control =
        e.target instanceof Element ? e.target.closest("a, button") : null;

      if (
        e.key !== "Enter" ||
        e.repeat ||
        e.isComposing ||
        (control && !rowRef.current?.contains(control))
      ) {
        return;
      }

      e.preventDefault();
      next();
    };

    window.addEventListener("keydown", onKey);

    return () => window.removeEventListener("keydown", onKey);
  }, [rowRef, judged]);
}
