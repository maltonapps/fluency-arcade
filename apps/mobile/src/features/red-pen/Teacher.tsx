import { RED_PEN, RULES } from "@fluency-arcade/core/config/game";
import type { RedPenState } from "@fluency-arcade/core/features/red-pen/redPenRun";
import { Animated, StyleSheet, View } from "react-native";

import { Stik } from "@/features/coach/Stik";
import { ART, keyframes } from "@/lib/pixelSteps";
import { useReduceMotion } from "@/lib/useReduceMotion";
import { useSpriteClock } from "@/lib/useSpriteClock";

import pen from "../../../assets/brand/red-pen/pen.png";
import type { BoardLayout } from "./boardLayout";

/** The web's `penUp`: 480 ms, up with each of his two cheers. */
const PEN_UP = { ms: 480, ...keyframes([0, 0.25, 0.5, 0.75, 1]) };
const PEN_Y = [-4, 0, -4, 0, 0];

type Pose = "idle" | "right" | "miss";

const poseOf = ({
  phase,
  outcome,
}: Pick<RedPenState, "phase" | "outcome">): Pose =>
  phase !== "resolving" || !outcome
    ? "idle"
    : outcome.loser === "rival"
      ? "right"
      : "miss";

/** Stik with a red pen as tall as he is, standing on the floor: he cheers at a right answer, lifting it, and winces at a miss. A picture here, not the tap toy he is elsewhere. */
export function Teacher({
  state,
  layout: { art, stikLeft, stikBottom },
}: {
  state: Pick<RedPenState, "phase" | "outcome" | "fxKey">;
  layout: BoardLayout;
}) {
  return (
    <View
      aria-hidden
      pointerEvents="none"
      style={[styles.part, { bottom: stikBottom, left: stikLeft }]}
    >
      {/* Keyed by the outcome so the same reaction twice plays twice. */}
      <StikAndPen key={state.fxKey} pose={poseOf(state)} art={art} />
    </View>
  );
}

/** The two of them in one pose, as in game over's strip too. */
export function StikAndPen({ pose, art }: { pose: Pose; art: number }) {
  const reduceMotion = useReduceMotion();
  const clock = useSpriteClock({
    ms: PEN_UP.ms,
    easing: PEN_UP.easing,
    still: reduceMotion || pose !== "right",
    once: true,
    rest: "end",
  });
  const translateY = clock.interpolate({
    inputRange: PEN_UP.inputRange,
    outputRange: PEN_Y.map((y) => y * art),
  });

  return (
    <View style={{ width: 44 * art, height: 44 * art }}>
      <Stik
        pose={pose}
        // A reaction plays over its outcome's hold, then he idles.
        reactMs={pose === "miss" ? RED_PEN.missHoldMs : RULES.hitPauseMs}
        style={[
          styles.part,
          styles.stik,
          // Drawn at the app's art pixel; this scene's may be another size.
          { left: -3 * art, transform: [{ scale: art / ART }] },
        ]}
      />
      <Animated.Image
        source={pen}
        fadeDuration={0}
        style={[
          styles.part,
          {
            bottom: 0,
            left: 29 * art,
            width: 8 * art,
            height: 44 * art,
            transform: [{ translateY }],
          },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  part: { position: "absolute" },
  stik: { bottom: 0, transformOrigin: "0% 100%" },
});
