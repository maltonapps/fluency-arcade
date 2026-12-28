import { Animated, StyleSheet, type TextStyle } from "react-native";

import { keyframes } from "@/lib/pixelSteps";
import { useReduceMotion } from "@/lib/useReduceMotion";
import { useSpriteClock } from "@/lib/useSpriteClock";
import { colors, fonts } from "@/theme/theme";

/** The web's `tagIn`: 240 ms, rising 8 points into view in 3 steps. */
const TAG_IN = { ms: 240, ...keyframes([0, 1], 3) };

/** The points just scored, arriving beside the score; mounted afresh for each outcome. */
export function PointsTag({
  label,
  style,
}: {
  label: string;
  style: TextStyle | undefined;
}) {
  const still = useReduceMotion();
  const clock = useSpriteClock({
    ms: TAG_IN.ms,
    easing: TAG_IN.easing,
    still,
    once: true,
    rest: "end",
  });
  const { inputRange } = TAG_IN;
  const arriving = {
    opacity: clock.interpolate({ inputRange, outputRange: [0, 1] }),
    transform: [
      { translateY: clock.interpolate({ inputRange, outputRange: [8, 0] }) },
    ],
  };

  return (
    <Animated.Text style={[styles.points, style, arriving]}>
      {label}
    </Animated.Text>
  );
}

const styles = StyleSheet.create({
  points: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    fontFamily: fonts.pixelBold,
    fontSize: 20,
    color: colors.ink,
    backgroundColor: colors.player,
  },
});
