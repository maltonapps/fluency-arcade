"use client";

import type { RedPenState } from "@fluency-arcade/core/features/red-pen/redPenRun";
import type { PackShell } from "@fluency-arcade/core/packs/types";
import { useTranslations } from "next-intl";
import { useEffect, useEffectEvent, useRef } from "react";

import { Button } from "@fluency-arcade/web-ui/components/ui/Button.tsx";
import { keyOwnedElsewhere } from "@fluency-arcade/web-ui/lib/keys.ts";

import { ChoiceRow } from "../../game/minigames/shared/ChoiceControls";
import { FeedbackBand } from "../duel/FeedbackBand";
import { KeyTag } from "../duel/ReadyStart";

import game from "../duel/game.module.css";
import p from "./redPen.module.css";

/** HARD's fix: the gap's three options in ALL GOOD's place, picked by tap, keys 1 to 3, or the arrow keys and Enter. */
function FixOptions({
  state,
  onFix,
}: {
  state: RedPenState;
  onFix: (option: string) => void;
}) {
  const t = useTranslations();
  const groupRef = useRef<HTMLDivElement>(null);

  // The spotted tile went inert as the options showed: focus moves to the first that can be picked.
  useEffect(() => {
    groupRef.current
      ?.querySelector<HTMLButtonElement>("button:enabled")
      ?.focus({ preventScroll: true });
  }, []);

  return (
    <div
      ref={groupRef}
      role="group"
      aria-label={t("redPen.fixAria")}
      className={p.fix}
    >
      <ChoiceRow
        round={state.round}
        phase={state.phase}
        outcome={state.outcome}
        animating={state.animating}
        onSubmit={onFix}
        className={p.fixRow}
        barred={state.round.pen?.wrong?.filling}
      />
    </div>
  );
}

/**
 * The row under the board (#1308): ALL GOOD, always in its place and only
 * as wide as it needs (greyed on EASY and before the first sentence), or
 * HARD's three options for the fix step in a row of the same height. 0
 * presses ALL GOOD from anywhere. The feedback band covers the row after
 * each outcome.
 */
export function RedPenAnswer({
  state,
  pack,
  onAllGood,
  onFix,
}: {
  state: RedPenState;
  pack: PackShell;
  onAllGood: () => void;
  onFix: (option: string) => void;
}) {
  const t = useTranslations();
  const { phase, round, step } = state;
  const fixing = step === "fix" && round.pen?.fix === true;
  const live = phase === "playing" && step === "spot";
  const open = live && round.pen?.allGood === true;
  const pressFromEffect = useEffectEvent(onAllGood);

  useEffect(() => {
    if (!open) {
      return;
    }

    const onKey = (e: KeyboardEvent) => {
      // 0 is no control's key, so it works from any tile; Enter stays the focused tile's or button's own.
      if (e.key === "0" && !e.repeat && !keyOwnedElsewhere(e)) {
        e.preventDefault();
        pressFromEffect();
      }
    };

    window.addEventListener("keydown", onKey);

    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <div className={`${game.controlStrip} ${p.answer}`}>
      {fixing ? (
        <FixOptions state={state} onFix={onFix} />
      ) : (
        <Button
          variant="primary"
          silent
          className={`${game.goldButton} ${p.allGood}`}
          aria-disabled={!open}
          aria-keyshortcuts="0"
          onClick={() => {
            if (open) {
              onAllGood();
            }
          }}
        >
          <KeyTag name="0" />
          {t("redPen.allGood")}
        </Button>
      )}
      <FeedbackBand state={state} pack={pack} cover />
    </div>
  );
}
