"use client";

import { avalancheView } from "@fluency-arcade/core/game/minigames/typing-race/avalancheView";
import { answerLang } from "@fluency-arcade/core/game/types";

import { ArcadeCountdown } from "@/features/duel/ArcadeCountdown";
import { DuelModeBar } from "@/features/duel/DuelModeBar";
import { KeyboardTip } from "@/features/duel/KeyboardTip.tsx";
import { ReadyLayer } from "@/features/duel/ReadyStart";
import { useGameBack } from "@/features/duel/useGameBack";
import { useKeyboardTip } from "@/features/duel/useKeyboardTip";
import { type MinigameScreenProps } from "@/game/types";

import { AvalancheScene } from "./AvalancheScene";
import { RaceBoard } from "./RaceBoard";
import { RaceGameOver } from "./RaceGameOver";
import { RaceGhost } from "./RaceGhost";
import { RaceHud } from "./RaceHud";
import { useChosenGrammar } from "./useChosenGrammar";
import { useRace } from "./useRace";
import { useRaceSounds } from "./useRaceSounds";

import styles from "@/features/duel/game.module.css";

import r from "./race.module.css";

/** Typing race types answers in the target language: its keyboard tip shows once before the first run. */
const TYPES_ANSWERS = { typesAnswers: true } as const;

/**
 * A Typing race run as Avalanche run (round 61, option A): BACK and sound in
 * the bar, then on the board the HUD, the snowy scene with Stik chased by
 * the wave, and the text under it; no name plate and no time bar.
 * Escape is BACK outside a live run.
 */
export function RaceScreen({
  pack,
  difficulty,
  best,
  book,
  account,
  onMenu,
  onOpenSignIn,
  settings,
}: MinigameScreenProps) {
  const { point } = useChosenGrammar(pack);
  // A grammar point from a Learn page deals only its own sentences (#1031).
  const {
    state,
    now,
    secondsSurvived,
    start,
    retrySave,
    toReady,
    type,
    enter,
  } = useRace(pack, difficulty, best, book, point?.id);
  const tip = useKeyboardTip(
    TYPES_ANSWERS,
    answerLang(pack.meta.target),
    start,
  );
  const { phase } = state;
  const avalanche = avalancheView(state, difficulty, now);

  useRaceSounds(state, avalanche.chase, now);
  const nav = useGameBack(phase, { settings, onMenu, toReady });

  return (
    <main className={`${styles.screen} ${styles.arcadeScreen} ${r.screen}`}>
      <DuelModeBar backAria={nav.backAria} onMenu={nav.back} />
      <div className={styles.board}>
        {phase !== "gameOver" && (
          <>
            <RaceHud
              state={state}
              now={now}
              secondsSurvived={secondsSurvived}
            />
            <AvalancheScene {...avalanche} still={phase !== "playing"}>
              {/* 3 · 2 · 1 over the mountain, as in every arcade game. */}
              <div
                className={styles.countdownLive}
                role="status"
                aria-live="assertive"
              >
                {phase === "countdown" && (
                  <ArcadeCountdown count={state.count} />
                )}
              </div>
            </AvalancheScene>
          </>
        )}
        {phase === "idle" ? (
          <RaceGhost />
        ) : phase === "gameOver" ? (
          <RaceGameOver
            state={state}
            seconds={secondsSurvived}
            pack={pack}
            signedIn={account.user != null}
            onStart={tip.onStart}
            onRetrySave={retrySave}
            onOpenSignIn={onOpenSignIn}
          />
        ) : (
          <RaceBoard state={state} pack={pack} onType={type} onEnter={enter} />
        )}
        {phase === "idle" && (
          <ReadyLayer onStart={tip.onStart} settings={settings} />
        )}
      </div>
      <KeyboardTip language={tip.language} onDone={tip.close} />
    </main>
  );
}
