import type { ReactNode } from "react";
import { Animated, StyleSheet, Text } from "react-native";
import { useTranslations } from "use-intl";

import { keyframes } from "@/lib/pixelSteps";
import { useAnnounce } from "@/lib/useAnnounce";
import { useReduceMotion } from "@/lib/useReduceMotion";
import { useSpriteClock } from "@/lib/useSpriteClock";
import { useWide } from "@/lib/WideScreen";
import { fluid } from "@/lib/wideSize";
import { BORDER, colors, fonts, pixelShadow } from "@/theme/theme";

import { useBoardStyles } from "./boardStyles";

/**
 * 3, 2, 1, GO in the board's middle, as every game counts down. `light`
 * draws the numbers over a dark scene (Wordbies' night): light, with the
 * night's pixel shadow. Each count beats in (the web's `countBeat`).
 */
export function Countdown({
  count,
  light = false,
}: {
  count: number;
  light?: boolean;
}) {
  const t = useTranslations();
  const size = useWideSize(count);
  const counting = count > 0 ? String(count) : t("countdownGo");

  useAnnounce(counting);

  return (
    <Beat key={count}>
      <Text
        accessibilityLiveRegion="assertive"
        style={
          count > 0
            ? [styles.count, light && styles.countLight, size]
            : [styles.go, size]
        }
      >
        {counting}
      </Text>
    </Beat>
  );
}

/** A count's size on a desktop, which follows the window's width, as the website's. */
function useWideSize(count: number) {
  const wide = useWide();
  const board = useBoardStyles();

  if (!wide || !board) {
    return null;
  }

  const fontSize = fluid(count > 0 ? board.count : board.go, wide);

  return [{ fontSize, lineHeight: fontSize }, count === 0 && board.goBox];
}

/** The web's `countBeat`: 240 ms, from 1.5 times the size to its own in 3 steps. */
const BEAT = { ms: 240, ...keyframes([0, 1], 3) };
const BEAT_SCALE = [1.5, 1];

/** One count's beat, mounted afresh for each; still with Reduce Motion. */
export function Beat({ children }: { children: ReactNode }) {
  const still = useReduceMotion();
  const clock = useSpriteClock({
    ms: BEAT.ms,
    easing: BEAT.easing,
    still,
    once: true,
    rest: "end",
  });
  const scale = clock.interpolate({
    inputRange: BEAT.inputRange,
    outputRange: BEAT_SCALE,
  });

  return (
    <Animated.View style={{ transform: [{ scale }] }}>{children}</Animated.View>
  );
}

const styles = StyleSheet.create({
  count: {
    fontFamily: fonts.pixelBold,
    fontSize: 110,
    lineHeight: 116,
    color: colors.ink,
  },
  countLight: {
    color: colors.board,
    textShadowColor: colors.night,
    textShadowOffset: { width: 6, height: 6 },
    textShadowRadius: 0,
  },
  go: {
    paddingHorizontal: 28,
    paddingVertical: 6,
    fontFamily: fonts.pixelBold,
    fontSize: 72,
    letterSpacing: 6,
    color: colors.ink,
    backgroundColor: colors.accent,
    borderWidth: BORDER,
    borderColor: colors.ink,
    boxShadow: pixelShadow(6, colors.ink),
  },
});
