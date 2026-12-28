import { Animated, StyleSheet } from "react-native";

import { keyframes } from "@/lib/pixelSteps";
import { useReduceMotion } from "@/lib/useReduceMotion";
import { useSpriteClock } from "@/lib/useSpriteClock";
import { colors } from "@/theme/theme";

import { useSceneArt } from "./useSceneArt";

/** The web's `flash`: CAUGHT!'s white fades in 4 steps. */
const FLASH = { ms: 600, ...keyframes([0, 1], 4) };
/** The web's `edgeBlink`: the red edge faint for the second half of each 500 ms. */
const BLINK = { ms: 500, ...keyframes([0, 0.5, 1]) };
/** The web's `shake` while the snow is close, and `caughtShake`, dying down, on CAUGHT!. */
const SHAKE = { ms: 240, ...keyframes([0, 0.25, 0.5, 0.75, 1]) };
const SHAKE_X = [1, 0, -1, 0, 0];
const SHAKE_Y = [0, 1, 0, -1, 0];
const CAUGHT = { ms: 600, ...keyframes([0, 0.15, 0.3, 0.45, 0.6, 0.75, 1]) };
const CAUGHT_X = [3, -3, 2, -2, 1, 0, 0];
const CAUGHT_Y = [-2, 2, 2, -1, 1, 0, 0];

/** The snow close: the scene's red edge, blinking; steady with Reduce Motion. */
export function Edge() {
  const { pt } = useSceneArt();
  const clock = useSpriteClock({
    ms: BLINK.ms,
    easing: BLINK.easing,
    still: useReduceMotion(),
  });
  const opacity = clock.interpolate({
    inputRange: BLINK.inputRange,
    outputRange: [1, 0.25, 1],
  });

  return (
    <Animated.View style={[styles.edge, { borderWidth: pt(4), opacity }]} />
  );
}

/** CAUGHT!'s white flash over the scene; left out with Reduce Motion. */
export function Flash() {
  const clock = useSpriteClock({
    ms: FLASH.ms,
    easing: FLASH.easing,
    once: true,
    still: false,
  });
  const opacity = clock.interpolate({
    inputRange: FLASH.inputRange,
    outputRange: [1, 0],
  });

  return useReduceMotion() ? null : (
    <Animated.View style={[styles.flash, { opacity }]} />
  );
}

/** The scene's shake: a pixel each way while the snow is close, and CAUGHT!'s that dies down; none with Reduce Motion. */
export function useShake(danger: boolean, popped: boolean) {
  const reduceMotion = useReduceMotion();
  const close = useSpriteClock({
    ms: SHAKE.ms,
    easing: SHAKE.easing,
    still: reduceMotion || !danger,
  });
  const caught = useSpriteClock({
    ms: CAUGHT.ms,
    easing: CAUGHT.easing,
    once: true,
    still: reduceMotion || !popped,
    rest: "end",
  });
  const move = (
    clock: Animated.Value,
    at: number[],
    x: number[],
    y: number[],
  ) => [
    { translateX: clock.interpolate({ inputRange: at, outputRange: x }) },
    { translateY: clock.interpolate({ inputRange: at, outputRange: y }) },
  ];

  if (reduceMotion) {
    return [];
  }

  return popped
    ? move(caught, CAUGHT.inputRange, CAUGHT_X, CAUGHT_Y)
    : danger
      ? move(close, SHAKE.inputRange, SHAKE_X, SHAKE_Y)
      : [];
}

const styles = StyleSheet.create({
  edge: {
    ...StyleSheet.absoluteFill,
    zIndex: 6,
    borderColor: colors.rival,
  },
  flash: {
    ...StyleSheet.absoluteFill,
    zIndex: 6,
    backgroundColor: colors.board,
  },
});
