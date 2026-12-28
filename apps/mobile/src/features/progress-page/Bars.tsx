import { StyleSheet, Text, View } from "react-native";

import { colors, fonts } from "@/theme/theme";

import { SPEED_BAR } from "./progressStyles";

/** Each lane's bars' colour (`charts.module.css`). */
const BAR = {
  solid: colors.line,
  right: colors.line,
  speed: SPEED_BAR,
  slow: colors.wrongInk,
} as const;

/** A chart's kind, which picks its bars' colour. */
export type BarKind = keyof typeof BAR;

/**
 * A lane's bars (round 73, option B; the web's `Bars`): oldest first, the
 * newest teal (TOO SLOW's red, outlined), a point without play a gap.
 * `newest` labels the newest bar (an opened row's charts); `aria` names
 * the plot, or null when a lane beside it already reads it out.
 */
export function Bars({
  heights,
  kind,
  newest = null,
  aria,
  height,
}: {
  /** 0 to 1, oldest first. */
  heights: readonly number[];
  kind: BarKind;
  newest?: string | null;
  aria: string | null;
  height: number;
}) {
  const last = heights.length - 1;

  return (
    <View
      {...(aria === null
        ? {
            "aria-hidden": true,
          }
        : {
            accessible: true,
            accessibilityRole: "image" as const,
            accessibilityLabel: aria,
          })}
      style={[styles.bars, { height }]}
    >
      {heights.map((h, i) => (
        // Fixed while shown: one slot per point, oldest first.
        <View key={i} style={styles.slot}>
          <View
            style={[
              styles.bar,
              { backgroundColor: BAR[kind], height: `${String(100 * h)}%` },
              i === last && (kind === "slow" ? styles.slowNow : styles.now),
            ]}
          />
        </View>
      ))}
      {newest !== null && (
        // On a line of its own over the tallest bar, right-aligned over the newest.
        <Text numberOfLines={1} style={styles.newest}>
          {newest}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  bars: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 2,
    borderBottomWidth: 3,
    borderColor: colors.ink,
  },
  slot: { flex: 1, minWidth: 0, height: "100%", justifyContent: "flex-end" },
  bar: { width: "100%" },
  now: { backgroundColor: colors.player },
  slowNow: { borderWidth: 2, borderColor: colors.ink },
  newest: {
    position: "absolute",
    right: 0,
    bottom: "100%",
    fontFamily: fonts.pixelBold,
    fontSize: 12,
    lineHeight: 14,
    color: colors.ink,
  },
});
