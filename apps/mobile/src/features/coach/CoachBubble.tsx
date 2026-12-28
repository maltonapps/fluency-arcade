import { COACH } from "@fluency-arcade/core/config/game";
import type { CoachPhase } from "@fluency-arcade/core/features/coach/coachPhase";
import type { ReactNode } from "react";
import { Pressable, StyleSheet, View, type ViewStyle } from "react-native";

import { PixelArt } from "@/components/ui/PixelArt";
import { useReduceMotion } from "@/lib/useReduceMotion";
import type { Wide } from "@/lib/wideSize";
import { BORDER, colors, pixelShadow } from "@/theme/theme";

import { CoachDots } from "./CoachDots";

/** The bubble's tail, pointing down-left at Stik: its edge, and the board's colour inside it. */
const TAIL_EDGE = ["0001", "0001", "0010", "0100", "1111"] as const;
const TAIL_FILL = ["0000", "0000", "0001", "0011", "0000"] as const;

/** A window narrower than this has no room for the button beside the tip. */
const BESIDE = 1000;

/** The bubble growing from its dots to the whole tip: CSS's own transition, which React Native's styles don't name. */
const OPENING = {
  transitionProperty: "width, height",
  transitionDuration: `${String(COACH.openMs)}ms`,
  transitionTimingFunction: "ease-out",
} as ViewStyle;

/**
 * Stik's game over tip on a desktop, as the website's: Stik on the left and
 * the tip in a speech bubble at his feet, in a row held at its full height,
 * so nothing moves as the bubble opens. A good game's tip (`quiet`) has no
 * `button`, so its row is shorter.
 */
export function CoachBubble({
  wide,
  phase,
  quiet,
  hidden,
  stik,
  tip,
  button,
  onSkip,
}: {
  wide: Wide;
  phase: CoachPhase;
  quiet: boolean;
  /** Not read out: the tip there only holds the real one's place. */
  hidden: boolean;
  stik: ReactNode;
  tip: ReactNode;
  button: ReactNode;
  onSkip: () => void;
}) {
  const reduceMotion = useReduceMotion();
  const under = 100 * wide.vw * wide.s < BESIDE;
  const waiting = phase === "dots" || phase === "hold";

  return (
    <View
      style={[styles.row, under && styles.rowUnder, quiet && styles.rowQuiet]}
    >
      {stik}
      <Pressable
        // A click shortcut only: screen readers get the whole tip from the start.
        accessible={false}
        focusable={false}
        tabIndex={-1}
        aria-hidden={hidden}
        onPress={onSkip}
        style={styles.region}
      >
        <View
          style={[
            styles.bubble,
            !waiting && styles.open,
            phase === "open" && !reduceMotion && OPENING,
          ]}
        >
          <View style={styles.tail}>
            <PixelArt rows={TAIL_EDGE} px={4} color={colors.ink} />
            <View style={StyleSheet.absoluteFill}>
              <PixelArt rows={TAIL_FILL} px={4} color={colors.board} />
            </View>
          </View>
          {waiting && (
            <View style={styles.dots}>
              <CoachDots still={reduceMotion} />
            </View>
          )}
        </View>
        <View style={[styles.content, under && styles.contentUnder]}>
          <View style={!under && styles.tip}>{tip}</View>
          {button}
        </View>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "flex-end", gap: 22, height: 140 },
  rowUnder: { height: 224 },
  rowQuiet: { height: 84 },
  region: { flex: 1, alignSelf: "stretch", minWidth: 0 },
  bubble: {
    position: "absolute",
    bottom: 0,
    left: 0,
    width: 76,
    height: 44,
    backgroundColor: colors.board,
    borderWidth: BORDER,
    borderColor: colors.ink,
    boxShadow: pixelShadow(4, colors.ink),
  },
  open: { width: "100%", height: "100%" },
  tail: { position: "absolute", bottom: 10, left: -20 },
  dots: { position: "absolute", top: 0, bottom: 0, left: 12 },
  content: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    flexDirection: "row",
    alignItems: "center",
    gap: 20,
    paddingVertical: 4,
    paddingHorizontal: 22,
  },
  contentUnder: {
    flexDirection: "column",
    alignItems: "stretch",
    justifyContent: "center",
    gap: 12,
  },
  tip: { flex: 1, minWidth: 0 },
});
