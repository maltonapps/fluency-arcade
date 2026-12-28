import { Animated, StyleSheet, type ViewStyle } from "react-native";

import { keyframes } from "@/lib/pixelSteps";
import { useReduceMotion } from "@/lib/useReduceMotion";
import { useSpriteClock } from "@/lib/useSpriteClock";
import { useWide } from "@/lib/WideScreen";
import { colors } from "@/theme/theme";

/** The web's `hurtFlash`: 480 ms, on at 0% and 50%, off at 25%, 75% and the end. */
const FLASH = { ms: 480, ...keyframes([0, 0.25, 0.5, 0.75, 1]) };
const FLASH_OPACITY = [1, 0, 1, 0, 0];
/** Reduce Motion: the web's `steadyFlash`, on for the same 480 ms. */
const STEADY = { ms: 480, ...keyframes([0, 1]) };
const STEADY_OPACITY = [1, 0];

/** On a desktop it is the window's edge, not the board's frame's: CSS's own `fixed`, which React Native's styles don't name. */
const WINDOW = { position: "fixed", zIndex: 10 } as unknown as ViewStyle;

/**
 * The red frame that flashes twice when a heart of yours breaks, mounted
 * afresh for each (keyed on `hurtKey`); one steady flash with Reduce Motion.
 */
export function HurtFlash() {
  const steady = useReduceMotion();
  const wide = useWide();
  const { ms, easing, inputRange } = steady ? STEADY : FLASH;
  const clock = useSpriteClock({ ms, easing, still: false, once: true });
  const opacity = clock.interpolate({
    inputRange,
    outputRange: steady ? STEADY_OPACITY : FLASH_OPACITY,
  });

  return (
    <Animated.View
      pointerEvents="none"
      style={[styles.hurt, wide && WINDOW, { opacity }]}
    />
  );
}

const styles = StyleSheet.create({
  hurt: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    borderWidth: 8,
    borderColor: colors.rival,
  },
});
