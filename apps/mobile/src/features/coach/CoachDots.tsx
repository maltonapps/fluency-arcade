import { Animated, StyleSheet, View } from "react-native";

import { keyframes } from "@/lib/pixelSteps";
import { useSpriteClock } from "@/lib/useSpriteClock";
import { colors } from "@/theme/theme";

/** The web's `coachDot`: 900 ms, keyframes at 0, 50% and 100%, `steps(3, end)`. */
const DOT_MS = 900;
const DOT = keyframes([0, 0.5, 1], 3);
/** Each dot starts this much after the one before (the web's `animation-delay`). */
const DOT_STAGGER_MS = 150;

/** The coach's typing dots while the tip loads, each rising and darkening in turn; still with Reduce Motion. */
export function CoachDots({ still }: { still: boolean }) {
  return (
    <View aria-hidden style={styles.dots}>
      {[0, 1, 2].map((i) => (
        <Dot key={i} delayMs={i * DOT_STAGGER_MS} still={still} />
      ))}
    </View>
  );
}

function Dot({ delayMs, still }: { delayMs: number; still: boolean }) {
  const clock = useSpriteClock({
    ms: DOT_MS,
    still,
    delayMs,
    easing: DOT.easing,
  });

  return (
    <Animated.View
      style={[
        styles.dot,
        {
          opacity: clock.interpolate({
            inputRange: DOT.inputRange,
            outputRange: [0.35, 1, 0.35],
          }),
          transform: [
            {
              translateY: clock.interpolate({
                inputRange: DOT.inputRange,
                outputRange: [0, -6, 0],
              }),
            },
          ],
        },
      ]}
    />
  );
}

const styles = StyleSheet.create({
  // Where the tip will be: at the start of its line, halfway down (the web's phone strip).
  dots: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 0,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  dot: { width: 7, height: 7, backgroundColor: colors.ink, opacity: 0.35 },
});
