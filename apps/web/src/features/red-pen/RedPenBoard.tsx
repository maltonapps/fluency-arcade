"use client";

import { FUSE_SEGMENTS } from "@fluency-arcade/core/config/game";
import type { RedPenState } from "@fluency-arcade/core/features/red-pen/redPenRun";
import { missesOf } from "@fluency-arcade/core/game/duel";
import { useTranslations } from "next-intl";
import type { CSSProperties } from "react";

import { ArcadeCountdown } from "@/features/duel/ArcadeCountdown";

import { LangSpan } from "@fluency-arcade/web-ui/components/LangSpan.tsx";

import { PenTiles } from "./PenTiles";

import game from "../duel/game.module.css";
import p from "./redPen.module.css";

/** The time left as a chalk line, rubbed out from the right a fuse segment at a time. */
function ChalkLine({ lit, active }: { lit: number; active: boolean }) {
  const t = useTranslations();

  return (
    <span
      className={p.time}
      role="meter"
      aria-label={t("timeLeftAria")}
      aria-valuemin={0}
      aria-valuemax={FUSE_SEGMENTS}
      aria-valuenow={lit}
    >
      <span
        className={`${p.chalkLine} ${active && lit <= FUSE_SEGMENTS / 4 ? p.chalkLow : ""}`}
        style={{ "--lit": lit / FUSE_SEGMENTS } as CSSProperties}
      />
    </span>
  );
}

/**
 * The chalkboard (#1308): the sentence's meaning on a pinned paper note,
 * the sentence as tiles, and the time as a chalk line under it. After an
 * outcome the wrong tile gets the red ring and its right form, a wrong tap
 * a cross, and a right sentence the teal tick. Clean before the first
 * sentence, with the countdown on it.
 */
export function RedPenBoard({
  state,
  fuseLit,
  onTap,
}: {
  state: RedPenState;
  fuseLit: number;
  onTap: (index: number) => void;
}) {
  const t = useTranslations();
  const { phase, round, outcome, step, tapped, count, fxKey, roundShownAt } =
    state;
  const { pen, translation } = round;
  const dealt = phase === "playing" || phase === "resolving";
  const judged = phase === "resolving" && outcome != null;
  const missed = judged && outcome.loser === "you";
  // The two shakes are alike; taking turns on each miss replays it back to back.
  const shake = missesOf(state.rounds).length % 2 ? p.shake : p.shakeAgain;

  return (
    <div
      className={`${p.chalkboard} ${missed ? shake : ""} ${phase === "idle" ? p.clean : ""}`}
    >
      <span className={p.pin} aria-hidden="true" />
      <div className={p.note}>
        {dealt && translation && (
          <LangSpan key={roundShownAt} t={translation} className={p.noteText} />
        )}
      </div>
      {dealt && pen ? (
        // Keyed by the sentence, so each one is wiped on afresh.
        <div key={roundShownAt} className={p.sentence}>
          <PenTiles
            pen={pen}
            lang={round.prompt}
            shown={judged || step === "fix"}
            tapped={tapped}
            fixing={phase === "playing" && step === "fix"}
            live={phase === "playing" && step === "spot"}
            roundKey={roundShownAt}
            onTap={onTap}
          />
          <span className={p.duster} aria-hidden="true" />
          {judged && pen.wrong === null && (
            <span className={p.tick}>
              <span className={game.srOnly}>{t("redPen.nothingWrong")}</span>
            </span>
          )}
        </div>
      ) : (
        <div className={p.sentence} />
      )}
      <ChalkLine
        lit={dealt ? fuseLit : FUSE_SEGMENTS}
        active={phase === "playing"}
      />
      {missed && <span key={fxKey} className={p.dust} aria-hidden="true" />}
      <div className={game.countdownLive} role="status" aria-live="assertive">
        {phase === "countdown" && <ArcadeCountdown count={count} />}
      </div>
      <span className={p.tray} aria-hidden="true" />
    </div>
  );
}
