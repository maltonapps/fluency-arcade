import { Animated, StyleSheet, View } from "react-native";

import { heldRange, keyframes } from "@/lib/pixelSteps";
import { useReduceMotion } from "@/lib/useReduceMotion";
import { useSpriteClock } from "@/lib/useSpriteClock";
import { colors } from "@/theme/theme";

import { FROM_BOTTOM } from "./roadLayout";

/** The web's `laneFlash`: 420 ms, on at 0% and 50%, off at 25%, 75% and the end. */
const FLASH = { ms: 420, ...keyframes([0, 0.25, 0.5, 0.75, 1]) };
const FLASH_OPACITY = [0.75, 0, 0.75, 0, 0];

/** A right answer: the lane flashes teal, mounted afresh for each; not with Reduce Motion. */
export function LaneFlash({ art }: { art: number }) {
  const clock = useSpriteClock({
    ms: FLASH.ms,
    easing: FLASH.easing,
    still: useReduceMotion(),
    once: true,
    rest: "end",
  });
  const opacity = clock.interpolate({
    inputRange: FLASH.inputRange,
    outputRange: FLASH_OPACITY,
  });

  return (
    <Animated.View
      style={[
        styles.flash,
        { bottom: FROM_BOTTOM.road * art, height: 30 * art, opacity },
      ]}
    />
  );
}

/** The speed lines' places down their 36 art pixels, one every 7. */
const LINES = [0, 7, 14, 21, 28, 35] as const;

/** A stage cleared: speed lines behind the scooter for the band's time. */
export function SpeedLines({ width, art }: { width: number; art: number }) {
  const clock = useSpriteClock({ ms: 240, still: useReduceMotion() });
  const translateX = clock.interpolate(heldRange([0, -6 * art]));

  return (
    <Animated.View
      style={[
        styles.lines,
        {
          bottom: FROM_BOTTOM.speedLines * art,
          width: width * 0.34,
          height: 36 * art,
          transform: [{ translateX }],
        },
      ]}
    >
      {LINES.map((top) => (
        <View
          key={top}
          style={[styles.line, { top: top * art, height: art }]}
        />
      ))}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  flash: {
    position: "absolute",
    right: 0,
    left: 0,
    backgroundColor: colors.player,
  },
  lines: { position: "absolute", left: 0 },
  line: {
    position: "absolute",
    right: 0,
    left: 0,
    backgroundColor: colors.board,
  },
});
