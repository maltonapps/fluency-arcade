import { isUnsaved } from "@fluency-arcade/core/features/duel/gameSave";
import { trainingSquares } from "@fluency-arcade/core/features/training/trainingDraw";
import { trainingSetName } from "@fluency-arcade/core/features/training/trainingSetName";
import { leavesOnEscape } from "@fluency-arcade/core/game/back";
import { Keyboard, StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { Screen } from "@/components/Screen";
import { DuelBoard } from "@/features/duel/DuelBoard";
import { DuelFrame } from "@/features/duel/DuelFrame";
import { Hud } from "@/features/duel/Hud";
import { HurtFlash } from "@/features/duel/HurtFlash";
import { NotSaved } from "@/features/duel/NotSaved";
import { useDeviceBack } from "@/lib/useDeviceBack";
import { useKey } from "@/lib/useKey";
import { colors, fonts } from "@/theme/theme";

import { TrainingBar } from "./TrainingBar";
import { type PlayedSet, useTrainingSet } from "./useTrainingSet";

/**
 * One set of a training, in its game's board (the web's `TrainingGame`):
 * the set's name over a bar with a part for each word, and no hearts. It
 * starts on its own, and once its answers are saved it hands on the words
 * right. BACK, Android's too, leaves for the training's start screen.
 */
export function TrainingGame({
  onLeave,
  ...played
}: PlayedSet & { onLeave: () => void }) {
  const t = useTranslations();
  const { state, fuseLit, start, submit, spoken, retry } =
    useTrainingSet(played);
  const { pack, set } = played;
  const leave = () => {
    Keyboard.dismiss();
    onLeave();
  };

  useDeviceBack(true, leave);
  useKey("Escape", leave, leavesOnEscape(state.phase));

  return (
    <Screen game>
      <DuelFrame
        jolt={state.hurtKey}
        onBack={leave}
        backLabel={t("nav.backAria")}
      >
        <Hud
          state={state}
          progress={
            <View style={styles.progress}>
              <Text accessibilityRole="header" style={styles.name}>
                {trainingSetName(set.reason, pack, t)}
              </Text>
              <TrainingBar parts={trainingSquares(state)} />
            </View>
          }
        />
        {isUnsaved(state) ? (
          <View style={styles.unsaved}>
            <NotSaved save={state.save} onRetry={retry} />
          </View>
        ) : (
          <DuelBoard
            // The last word stays on the board while its set is saved.
            state={
              state.phase === "gameOver"
                ? { ...state, phase: "resolving" }
                : state
            }
            pack={pack}
            minigameId={set.game}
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

const styles = StyleSheet.create({
  progress: { gap: 4 },
  name: {
    paddingHorizontal: 12,
    fontFamily: fonts.pixelBold,
    fontSize: 13,
    letterSpacing: 1,
    color: colors.ink,
  },
  unsaved: { flex: 1, justifyContent: "center", padding: 20 },
});
