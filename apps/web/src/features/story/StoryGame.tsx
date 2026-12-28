"use client";

import { DEFAULT_DIFFICULTY } from "@fluency-arcade/core/config/game";
import type { StoryDifficulty } from "@fluency-arcade/core/features/story/storyRounds";
import { leavesOnEscape } from "@fluency-arcade/core/game/back";
import { type DuelState, missesOf } from "@fluency-arcade/core/game/duel";
import { progressSquares } from "@fluency-arcade/core/game/progressSquares";
import type { LanguagePack, Scene } from "@fluency-arcade/core/packs/types";
import { useTranslations } from "next-intl";
import { useEffect, useEffectEvent } from "react";

import { gapGuard } from "@/game/minigames/gap-guard/GapGuard";
import { sentenceBuilding } from "@/game/minigames/sentence-building/SentenceBuilding";
import { wordStrike } from "@/game/minigames/word-strike/WordStrike";
import type { Minigame } from "@/game/types";
import { useDuel } from "@/game/useDuel";

import { useEscape } from "@fluency-arcade/web-ui/lib/useEscape.ts";

import { DuelBoard } from "../duel/DuelBoard";
import { DuelModeBar } from "../duel/DuelModeBar";
import { Hud } from "../duel/Hud";
import { KeyboardTip } from "../duel/KeyboardTip.tsx";
import { NamePlate } from "../duel/NamePlate";
import { useKeyboardTip } from "../duel/useKeyboardTip";
import { useSoloDuelSounds } from "../sound/useSoloDuelSounds";
import { LineSquares } from "./LineSquares";
import { StoryGameOver } from "./StoryGameOver";
import { StoryLineContext } from "./StoryLineContext";

import styles from "../duel/game.module.css";
import l from "./lines.module.css";

/** The solo game each difficulty plays its lines with (#594). */
const MINIGAME_OF: Record<StoryDifficulty, Minigame> = {
  easy: sentenceBuilding,
  medium: gapGuard,
  hard: wordStrike,
};

/**
 * A scene's game (boards St57BEasy, St57BMedium, St57BHard): the duel board
 * with your hearts, the score and a square per YOU line, each round the line
 * before it and the YOU line's English over the difficulty's controls. It
 * starts on its own; Escape or BACK goes back to the scene's page.
 */
export function StoryGame({
  pack,
  scene,
  difficulty,
  nextSceneId,
  onBack,
}: {
  pack: LanguagePack;
  scene: Scene;
  difficulty: StoryDifficulty;
  nextSceneId: string | null;
  onBack: () => void;
}) {
  const minigame = MINIGAME_OF[difficulty];
  const { state, fuseLit, start, retrySave, submit, spoken } = useDuel(
    pack,
    minigame,
    { direction: "toTarget", difficulty: DEFAULT_DIFFICULTY },
    null,
    null,
    null,
    { scene, difficulty },
  );
  const tip = useKeyboardTip(minigame, state.round.answerLang, start);

  useSoloDuelSounds(state, fuseLit);
  useEscape(onBack, { enabled: leavesOnEscape(state.phase) });

  // START was pressed on the scene's page: the game counts down at once.
  const begin = useEffectEvent(() => tip.onStart());

  useEffect(() => {
    begin();
  }, []);

  const lost = state.hurtKey > 0;

  return (
    <main className={styles.screen}>
      {lost && (
        <div
          key={state.hurtKey}
          className={styles.hurtFlash}
          aria-hidden="true"
        />
      )}
      <DuelModeBar onMenu={onBack} />
      <div
        className={`${styles.board} ${lost ? (missesOf(state.rounds).length % 2 ? styles.boardJolt : styles.boardJoltAgain) : ""}`}
      >
        <NamePlate name={scene.name.toUpperCase()} />
        {state.phase === "gameOver" ? (
          <StoryGameOver
            state={state}
            pack={pack}
            scene={scene}
            difficulty={difficulty}
            nextSceneId={nextSceneId}
            onStart={tip.onStart}
            onRetrySave={retrySave}
          />
        ) : (
          <StoryRound
            state={state}
            pack={pack}
            scene={scene}
            difficulty={difficulty}
            minigame={minigame}
            fuseLit={fuseLit}
            onStart={tip.onStart}
            onSubmit={submit}
            onSpoken={spoken}
          />
        )}
      </div>
      <KeyboardTip language={tip.language} onDone={tip.close} />
    </main>
  );
}

/** Until game over: the HUD with the line squares, the line before and YOU's number, and the round. */
function StoryRound({
  state,
  pack,
  scene,
  difficulty,
  minigame,
  fuseLit,
  onStart,
  onSubmit,
  onSpoken,
}: {
  state: DuelState;
  pack: LanguagePack;
  scene: Scene;
  difficulty: StoryDifficulty;
  minigame: Minigame;
  fuseLit: number;
  onStart: () => void;
  onSubmit: (answer: string, itemId?: string) => void;
  onSpoken: () => void;
}) {
  const t = useTranslations();
  const squares = progressSquares(state);
  const live = state.phase === "playing" || state.phase === "resolving";

  return (
    <>
      <Hud
        state={state}
        progress={
          <LineSquares
            states={squares}
            label={t("story.over.linesAria", {
              n: squares.filter((s) => s === "right").length,
              total: squares.length,
            })}
          />
        }
      />
      {live && (
        <StoryLineContext
          scene={scene}
          promptId={state.round.promptId}
          target={pack.meta.target}
        />
      )}
      <DuelBoard
        state={state}
        pack={pack}
        minigame={minigame}
        fuseLit={fuseLit}
        onStart={onStart}
        onSubmit={onSubmit}
        onSpoken={onSpoken}
        stripNote={
          difficulty === "hard" && (
            <p className={l.spacing}>{t("story.spacing")}</p>
          )
        }
      />
    </>
  );
}
