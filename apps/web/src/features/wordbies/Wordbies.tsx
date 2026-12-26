"use client";

import {
  type WordbiesMode,
  wordbiesMode,
} from "@fluency-arcade/core/features/wordbies/wordbiesMode";
import {
  answerLang,
  type ArcadeBook,
  type Difficulty,
  type Direction,
} from "@fluency-arcade/core/game/types";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

import { DuelModeBar } from "../duel/DuelModeBar";
import { KeyboardTip } from "../duel/KeyboardTip.tsx";
import { ReadyLayer } from "../duel/ReadyStart";
import { useGameBack } from "../duel/useGameBack";
import { useKeyboardTip } from "../duel/useKeyboardTip";
import { useWordbies } from "./useWordbies";
import { useWordbiesSounds } from "./useWordbiesSounds";
import { WordbiesGameOver } from "./WordbiesGameOver";
import { WordbiesHud } from "./WordbiesHud";
import { WordbiesOverlay } from "./WordbiesOverlay";
import { WordbiesAnswer } from "./WordbiesPicks";
import { WordbiesScene } from "./WordbiesScene";

import styles from "../duel/game.module.css";
import w from "./wordbies.module.css";

/** Typed, Wordbies' keyboard tip shows once before the first run, as Word Strike's does; PICK has none. */
const TIP_BY = {
  type: { typesAnswers: true },
  pick: {},
} as const satisfies Record<WordbiesMode["answerBy"], { typesAnswers?: true }>;

/**
 * A Wordbies run in the duel frame (round 53, option A): BACK and sound in
 * the bar, then the HUD and wave bar, the graveyard and the answer input on
 * the board, or game over in their place. No arcade game shows a name plate,
 * so the name is the page's heading for screen readers only (#1346). Escape is BACK
 * outside a live run. BACK steps back to the ready screen, and leaves for
 * ARCADE from there (#1175).
 */
export function Wordbies({
  pack,
  difficulty,
  direction,
  arcade,
  best,
  onMenu,
  settings,
}: {
  pack: LanguagePack;
  difficulty: Difficulty;
  direction: Direction;
  /** What the run deals from (#1247). */
  arcade: ArcadeBook;
  /** The account's best in this pack; null for a guest. */
  best: number | null;
  onMenu: () => void;
  /** Its settings under START on the ready screen (`WordbiesChips`). */
  settings: ReactNode;
}) {
  const t = useTranslations();

  const { state, start, retrySave, toReady, answer, room } = useWordbies(
    pack,
    difficulty,
    direction,
    arcade,
    best,
  );
  const { answerBy } = wordbiesMode(difficulty);
  const lang = answerLang(
    direction === "toTarget" ? pack.meta.target : pack.meta.base,
  );
  const tip = useKeyboardTip(TIP_BY[answerBy], lang, start);
  const { phase, hurtKey } = state;

  useWordbiesSounds(state);
  const leaveAria = t("wordbies.backAria");
  const nav = useGameBack(phase, { settings, onMenu, toReady, leaveAria });

  return (
    <main className={`${styles.screen} ${styles.arcadeScreen} ${w.screen}`}>
      {hurtKey > 0 && (
        <div key={hurtKey} className={styles.hurtFlash} aria-hidden="true" />
      )}
      <DuelModeBar backAria={nav.backAria} onMenu={nav.back} />
      {/* The two jolts are alike; taking turns on each heart lost replays it back to back. */}
      <div
        className={`${styles.board} ${w.board} ${hurtKey ? (hurtKey % 2 ? styles.boardJolt : styles.boardJoltAgain) : ""}`}
      >
        <h1 className={styles.srOnly}>{t("wordbies.name")}</h1>
        <WordbiesHud state={state} />
        {phase === "gameOver" ? (
          <WordbiesGameOver
            state={state}
            pack={pack}
            onStart={tip.onStart}
            onRetrySave={retrySave}
          />
        ) : (
          <>
            <WordbiesScene
              state={state}
              label={t("wordbies.sceneAria")}
              overlay={<WordbiesOverlay state={state} />}
              onRoom={room}
            />
            <WordbiesAnswer
              answerBy={answerBy}
              state={state}
              answerLang={lang}
              onAnswer={answer}
            />
          </>
        )}
        {phase === "idle" && (
          <ReadyLayer onStart={tip.onStart} settings={settings} />
        )}
      </div>
      <KeyboardTip language={tip.language} onDone={tip.close} />
    </main>
  );
}
