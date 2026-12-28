import { ringCircles } from "@fluency-arcade/core/features/progress-page/ring";
import type { ReactNode } from "react";
import { type StyleProp, StyleSheet, View, type ViewStyle } from "react-native";
import Svg, { Circle, G } from "react-native-svg";

import { colors } from "@/theme/theme";

/**
 * A ring (round 73, option B; the web's `Ring`): a share as a teal arc
 * over a track cut into 40 segments, a second share as an ink arc inside
 * it (PACK COVERAGE's SOLID), and what it shows in the middle. A null
 * share draws the track alone (loading, never played); no shares draw
 * SPEED's dashed circle. Drawn at `size` (the web's tablet and desktop
 * size); `style` sets the width it shows at, so a phone's smaller ring
 * keeps its proportions.
 */
export function Ring({
  size,
  thick,
  shares,
  label,
  style,
  children,
}: {
  size: number;
  /** The stroke, as a share of `size`. */
  thick: number;
  /** Shares 0 to 1, outermost first. */
  shares: readonly (number | null)[];
  /** What the ring shows, in words; null when the text beside it says so. */
  label: string | null;
  /** Its width, which its height follows. */
  style: StyleProp<ViewStyle>;
  children?: ReactNode;
}) {
  const mid = size / 2;
  const at = { cx: mid, cy: mid, fill: "none" };

  return (
    <View
      {...(label === null
        ? {
            "aria-hidden": true,
          }
        : {
            accessible: true,
            accessibilityRole: "image",
            accessibilityLabel: label,
          })}
      style={[styles.ring, style]}
    >
      <Svg
        viewBox={`0 0 ${String(size)} ${String(size)}`}
        style={StyleSheet.absoluteFill}
      >
        {shares.length === 0 ? (
          <Circle
            {...at}
            r={mid - 3}
            stroke={colors.ink}
            strokeWidth={3}
            strokeDasharray="4 4"
          />
        ) : (
          ringCircles(size, thick, shares).map((circle, i) => (
            // Fixed while shown: one circle per share, outermost first.
            <G key={i} strokeWidth={circle.width}>
              <Circle {...at} r={circle.r} stroke={colors.track} />
              {circle.arc !== null && (
                <Circle
                  {...at}
                  r={circle.r}
                  stroke={i === 0 ? colors.player : colors.ink}
                  strokeDasharray={circle.arc}
                  transform={`rotate(-90 ${String(mid)} ${String(mid)})`}
                />
              )}
              <Circle
                {...at}
                r={circle.r}
                stroke={colors.white}
                strokeWidth={circle.width + 1}
                strokeDasharray={circle.ticks}
              />
            </G>
          ))
        )}
      </Svg>
      <View style={styles.middle}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  ring: { alignItems: "center", justifyContent: "center", aspectRatio: 1 },
  middle: { alignItems: "center", gap: 2 },
});
