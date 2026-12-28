import { DEFAULT_DIFFICULTY } from "@fluency-arcade/core/config/game";
import type { StoryDifficulty } from "@fluency-arcade/core/features/story/storyRounds";
import { leavesOnEscape } from "@fluency-arcade/core/game/back";
import type { DuelState } from "@fluency-arcade/core/game/duel";
import { progressSquares } from "@fluency-arcade/core/game/progressSquares";
import type { LanguagePack, Scene } from "@fluency-arcade/core/packs/types";
import { useEffect, useEffectEvent } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { Screen } from "@/components/Screen";
import { DuelBoard } from "@/features/duel/DuelBoard";
import { DuelFrame, HudRow } from "@/features/duel/DuelFrame";
import { Hud } from "@/features/duel/Hud";
import { HurtFlash } from "@/features/duel/HurtFlash";
import { useSaveStory } from "@/features/duel/useSaveGame";
import {
  MINIGAME_RULES,
  type MobileRoundMinigameId,
} from "@/game/minigames/mobileMinigames";
import { useSoloDuel } from "@/game/useSoloDuel";
import { useKey } from "@/lib/useKey";
import { colors, fonts } from "@/theme/theme";

import { LineSquares } from "./LineSquares";
import { StoryGameOver } from "./StoryGameOver";
import { StoryLineContext } from "./StoryLineContext";

/** The solo game each difficulty plays its lines with (#594). */
const MINIGAME_OF: Record<StoryDifficulty, MobileRoundMinigameId> = {
  easy: "sentence-building",
  medium: "gap-guard",
  hard: "word-strike",
};

/**
 * A scene's game (boards St57BEasy, St57BMedium, St57BHard, at App · 390):
 * the duel board with your hearts, the score and a square per YOU line,
 * each round the line before it and YOU's number over the difficulty's
 * controls, then its game over. It starts on its own, as START was pressed
 * on the scene's page. It is kept in the account's word history as a story
 * duel of its scene; it keeps no best score.
 */
export function StoryGame({
  pack,
  scene,
  difficulty,
  nextSceneId,
  onBack,
  onScene,
}: {
  pack: LanguagePack;
  scene: Scene;
  difficulty: StoryDifficulty;
  /** NEXT SCENE's scene once this one is cleared; null when every other scene is. */
  nextSceneId: string | null;
  /** BACK: the scene's page. */
  onBack: () => void;
  /** Game over's NEXT SCENE or SCENE: that scene's page. */
  onScene: (sceneId: string) => void;
}) {
  const t = useTranslations();
  const minigameId = MINIGAME_OF[difficulty];
  const { state, fuseLit, start, submit, spoken, onSaveStep } = useSoloDuel(
    pack,
    MINIGAME_RULES[minigameId],
    { direction: "toTarget", difficulty: DEFAULT_DIFFICULTY },
    null,
    { story: { scene, difficulty } },
  );

  const { retry } = useSaveStory(
    { packId: pack.meta.id, sceneId: scene.id, difficulty },
    state,
    onSaveStep,
  );

  useKey("Escape", onBack, leavesOnEscape(state.phase));

  const begin = useEffectEvent(start);

  useEffect(() => {
    begin();
  }, []);

  return (
    <Screen game>
      <DuelFrame
        jolt={state.hurtKey}
        onBack={onBack}
        backLabel={t("nav.backAria")}
      >
        {state.phase === "gameOver" ? (
          <>
            {/* The round's HUD is gone at game over: BACK and sound keep their row. */}
            <HudRow>
              <View style={styles.fill} />
            </HudRow>
            <StoryGameOver
              state={state}
              pack={pack}
              scene={scene}
              difficulty={difficulty}
              nextSceneId={nextSceneId}
              onStart={start}
              onRetrySave={retry}
              onScene={onScene}
            />
          </>
        ) : (
          <StoryRound
            state={state}
            pack={pack}
            scene={scene}
            difficulty={difficulty}
            fuseLit={fuseLit}
            onStart={start}
            onSubmit={submit}
            onSpoken={spoken}
          />
        )}
      </DuelFrame>
      {state.hurtKey > 0 && <HurtFlash key={state.hurtKey} />}
    </Screen>
  );
}

/** Until game over: the HUD with the line squares, the line before and YOU's number, and the round. */
function StoryRound({
  state,
  pack,
  scene,
  difficulty,
  fuseLit,
  onStart,
  onSubmit,
  onSpoken,
}: {
  state: DuelState;
  pack: LanguagePack;
  scene: Scene;
  difficulty: StoryDifficulty;
  fuseLit: number;
  onStart: () => void;
  onSubmit: (answer: string, itemId?: string) => void;
  onSpoken: () => void;
}) {
  const t = useTranslations();
  const live = state.phase === "playing" || state.phase === "resolving";
  const squares = progressSquares(state);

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
        minigameId={MINIGAME_OF[difficulty]}
        fuseLit={fuseLit}
        onStart={onStart}
        onSubmit={onSubmit}
        onSpoken={onSpoken}
        stripNote={
          difficulty === "hard" && (
            <Text style={styles.spacing}>{t("story.spacing")}</Text>
          )
        }
      />
    </>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  // Hard's note under the typed line.
  spacing: {
    marginTop: 8,
    fontFamily: fonts.pixelBold,
    fontSize: 12,
    letterSpacing: 2,
    color: colors.muted,
    textAlign: "center",
  },
});
