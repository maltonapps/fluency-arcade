import { Animated, StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { keyframes } from "@/lib/pixelSteps";
import { useReduceMotion } from "@/lib/useReduceMotion";
import { useSpriteClock } from "@/lib/useSpriteClock";
import { colors, fonts } from "@/theme/theme";

import { useSceneArt } from "./useSceneArt";

/** The web's `rise`: +1 floats up 14 art pixels and fades from 60%, in 5 steps. */
const RISE = { ms: 700, ...keyframes([0, 0.6, 1], 5) };
/** The web's `puff`: the snow drifts back and up and fades, in 3 steps. */
const PUFF = { ms: 600, ...keyframes([0, 1], 3) };

/** +1 over Stik's head for a word typed right, in the player's colour outlined in ink; still with Reduce Motion. */
export function PlusOne() {
  const { pt, stikX } = useSceneArt();
  const t = useTranslations();
  const clock = useSpriteClock({
    ms: RISE.ms,
    easing: RISE.easing,
    once: true,
    still: useReduceMotion(),
  });
  const opacity = clock.interpolate({
    inputRange: RISE.inputRange,
    outputRange: [1, 1, 0],
  });
  const translateY = clock.interpolate({
    inputRange: RISE.inputRange,
    outputRange: [0, -pt(14) * 0.6, -pt(14)],
  });
  const label = t("race.plusOne");

  return (
    <Animated.View
      style={[
        styles.plusOne,
        {
          bottom: pt(54),
          left: pt(stikX + 22),
          opacity,
          transform: [{ translateY }],
        },
      ]}
    >
      {/* The web's four ink text shadows: an outline two pixels wide. */}
      {OUTLINE.map(([x, y]) => (
        <Text
          key={`${String(x)},${String(y)}`}
          style={[styles.plusText, styles.outline, { left: x, top: y }]}
        >
          {label}
        </Text>
      ))}
      <Text style={styles.plusText}>{label}</Text>
    </Animated.View>
  );
}

const OUTLINE = [
  [2, 0],
  [-2, 0],
  [0, 2],
  [0, -2],
] as const;

/** GO's snow kicked up behind the sledge: five art-pixel flakes (the web's box shadows), as (x, bottom) from the first. */
const FLAKES = [
  { x: 0, y: 0, color: colors.board },
  { x: -5, y: 3, color: colors.board },
  { x: -9, y: -1, color: colors.board },
  { x: -4, y: -4, color: colors.line },
  { x: 2, y: 5, color: colors.line },
] as const;

/** GO's snow puff behind the sledge, drifting off; still with Reduce Motion. */
export function Puff() {
  const { pt, stikX } = useSceneArt();
  const clock = useSpriteClock({
    ms: PUFF.ms,
    easing: PUFF.easing,
    once: true,
    still: useReduceMotion(),
  });
  const range = (from: number, to: number) =>
    clock.interpolate({ inputRange: PUFF.inputRange, outputRange: [from, to] });

  return (
    <Animated.View
      style={[
        styles.puff,
        {
          bottom: pt(16),
          left: pt(stikX - 6),
          opacity: range(1, 0),
          transform: [
            { translateX: range(0, -pt(6)) },
            { translateY: range(0, -pt(4)) },
          ],
        },
      ]}
    >
      {FLAKES.map(({ x, y, color }) => (
        <View
          key={`${String(x)},${String(y)}`}
          style={[
            styles.flake,
            {
              left: pt(x),
              bottom: pt(y),
              width: pt(4),
              height: pt(4),
              backgroundColor: color,
            },
          ]}
        />
      ))}
    </Animated.View>
  );
}

/** Speed lines behind Stik as he pulls ahead: three short dashes (x, bottom, width). */
const DASHES = [
  { x: -14, y: 26, width: 7.5 },
  { x: -6, y: 33, width: 11.5 },
  { x: -18, y: 40, width: 15.5 },
] as const;

export function SpeedLines() {
  const { pt, stikX } = useSceneArt();

  return DASHES.map(({ x, y, width }) => (
    <View
      key={x}
      style={[
        styles.dash,
        {
          left: pt(stikX + x),
          bottom: pt(y),
          width: pt(width),
          height: pt(1),
        },
      ]}
    />
  ));
}

const styles = StyleSheet.create({
  plusOne: {
    position: "absolute",
    zIndex: 7,
  },
  plusText: {
    fontFamily: fonts.pixelBold,
    fontSize: 26,
    color: colors.player,
  },
  outline: { position: "absolute", color: colors.ink },
  puff: {
    position: "absolute",
    zIndex: 2,
  },
  flake: { position: "absolute" },
  dash: {
    position: "absolute",
    zIndex: 2,
    backgroundColor: colors.muted,
  },
});
