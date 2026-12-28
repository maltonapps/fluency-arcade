"use client";

import { isUnsaved } from "@fluency-arcade/core/features/duel/gameSave";
import { trainingSquares } from "@fluency-arcade/core/features/training/trainingDraw";
import { trainingSetName } from "@fluency-arcade/core/features/training/trainingSetName";
import { leavesOnEscape } from "@fluency-arcade/core/game/back";
import { missesOf } from "@fluency-arcade/core/game/duel";
import { useTranslations } from "next-intl";

import { useEscape } from "@fluency-arcade/web-ui/lib/useEscape.ts";

import { DuelBoard } from "../duel/DuelBoard";
import { DuelModeBar } from "../duel/DuelModeBar";
import { Hud } from "../duel/Hud";
import { KeyboardTip } from "../duel/KeyboardTip.tsx";
import { NamePlate } from "../duel/NamePlate";
import { NotSaved } from "../duel/NotSaved";
import { useSoloDuelSounds } from "../sound/useSoloDuelSounds";
import { TrainingBar } from "./TrainingBar";
import { type PlayedSet, useTrainingSet } from "./useTrainingSet";

import styles from "../duel/game.module.css";
import s from "./training.module.css";

/**
 * One set of a training, in its game's board under the set's name: a part of
 * the bar for each word, and no hearts. It starts on its own, and once its
 * answers are saved it hands on the words right. Escape or BACK leaves the
 * training.
 */
export function TrainingGame({
  onLeave,
  ...played
}: PlayedSet & { onLeave: () => void }) {
  const t = useTranslations();
  const { state, fuseLit, retrySave, submit, spoken, minigame, tip } =
    useTrainingSet(played);
  const { pack, set } = played;

  useSoloDuelSounds(state, fuseLit);
  useEscape(onLeave, { enabled: leavesOnEscape(state.phase) });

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
      <DuelModeBar onMenu={onLeave} />
      <div
        className={`${styles.board} ${lost ? (missesOf(state.rounds).length % 2 ? styles.boardJolt : styles.boardJoltAgain) : ""}`}
      >
        <NamePlate name={trainingSetName(set.reason, pack, t)} />
        <Hud
          state={state}
          progress={<TrainingBar parts={trainingSquares(state)} />}
        />
        {/* The last word stays on the board while its set is saved. */}
        {!isUnsaved(state) && (
          <DuelBoard
            state={
              state.phase === "gameOver"
                ? { ...state, phase: "resolving" }
                : state
            }
            pack={pack}
            minigame={minigame}
            fuseLit={fuseLit}
            onStart={tip.onStart}
            onSubmit={submit}
            onSpoken={spoken}
          />
        )}
        {isUnsaved(state) && (
          <div className={s.unsaved}>
            <NotSaved save={state.save} onRetry={retrySave} />
          </div>
        )}
      </div>
      <KeyboardTip language={tip.language} onDone={tip.close} />
    </main>
  );
}
