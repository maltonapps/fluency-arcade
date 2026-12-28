import { Animated, StyleSheet } from "react-native";

import { keyframes } from "@/lib/pixelSteps";
import { useSpriteClock } from "@/lib/useSpriteClock";
import { colors } from "@/theme/theme";

/** The web's `sparkle` keyframes: two blinks. */
const BLINK = keyframes([0, 0.25, 0.5, 0.75, 1]);

/** How far outside the border's ink line a pixel sits. */
const OUT = -12;

/** Each corner's pixel, and when it blinks: once the last pixels are in, one after another. */
const CORNERS = [
  { delayMs: 1300, place: { top: OUT, left: OUT } },
  { delayMs: 1400, place: { top: OUT, right: OUT } },
  { delayMs: 1500, place: { bottom: OUT, left: OUT } },
  { delayMs: 1600, place: { bottom: OUT, right: OUT } },
] as const;

function Corner({ delayMs, place }: (typeof CORNERS)[number]) {
  const clock = useSpriteClock({
    ms: 800,
    still: false,
    once: true,
    delayMs,
    easing: BLINK.easing,
  });
  const opacity = clock.interpolate({
    inputRange: BLINK.inputRange,
    outputRange: [1, 0, 1, 0, 0],
  });

  return <Animated.View style={[styles.pixel, place, { opacity }]} />;
}

/** Four pixels at the corners of a picture just finished, as the web's. Reduced motion leaves them out. */
export function Sparkle() {
  return CORNERS.map((corner) => <Corner key={corner.delayMs} {...corner} />);
}

const styles = StyleSheet.create({
  pixel: {
    position: "absolute",
    width: 4,
    height: 4,
    backgroundColor: colors.board,
  },
});
