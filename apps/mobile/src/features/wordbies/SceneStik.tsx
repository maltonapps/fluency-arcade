import { RULES } from "@fluency-arcade/core/config/game";
import type { WordbiesState } from "@fluency-arcade/core/features/wordbies/wordbies";
import { inDanger } from "@fluency-arcade/core/features/wordbies/wordbiesDanger";
import { Animated, StyleSheet, View, type ViewStyle } from "react-native";

import { Stik } from "@/features/coach/Stik";
import { ART, keyframes } from "@/lib/pixelSteps";
import { useReduceMotion } from "@/lib/useReduceMotion";
import { useSpriteClock } from "@/lib/useSpriteClock";
import { useWide } from "@/lib/WideScreen";

import { useSceneLook } from "./useSceneLook";

/** The website's `tremble`: 160 ms on a loop, an art pixel each way. */
const TREMBLE = { ms: 160, ...keyframes([0, 0.25, 0.75, 1]) };
const TREMBLE_X = [0, -1, 1, 0];

/** Stik at the scene's left: cheering as a wave sets off, wincing as a heart breaks and, on a desktop, trembling while a Wordbie is close, as on the website. */
export function SceneStik({ state }: { state: WordbiesState }) {
  const wide = useWide() !== null;
  const { art, stikLeft, ground } = useSceneLook();
  const reduceMotion = useReduceMotion();
  const paused = state.pausedAt !== null;
  const banded = state.bandUntil !== null;
  const clock = useSpriteClock({
    ms: TREMBLE.ms,
    easing: TREMBLE.easing,
    still: !wide || reduceMotion || paused || !inDanger(state),
  });
  const translateX = clock.interpolate({
    inputRange: TREMBLE.inputRange,
    outputRange: TREMBLE_X.map((x) => x * art),
  });

  return (
    <Animated.View
      style={[
        styles.stik,
        { bottom: ground, left: stikLeft, transform: [{ translateX }] },
      ]}
    >
      {/* CSS's own `zoom`, as `Zoomed`: he is drawn at a phone's art size. */}
      <View style={wide && ({ zoom: art / ART } as ViewStyle)}>
        <Stik
          key={banded ? `wave-${state.wave}` : `hurt-${state.hurtKey}`}
          pose={banded ? "right" : state.hurtKey > 0 ? "miss" : "idle"}
          reactMs={RULES.hitPauseMs}
          still={paused}
        />
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  stik: { position: "absolute", zIndex: 1 },
});
