import type { ReactNode } from "react";
import {
  Animated,
  type StyleProp,
  StyleSheet,
  View,
  type ViewStyle,
} from "react-native";

import { heldRange } from "@/lib/pixelSteps";
import { useReduceMotion } from "@/lib/useReduceMotion";
import { useSpriteClock } from "@/lib/useSpriteClock";

/**
 * Its children uncovered from the left (the web's stepped `clip-path`):
 * `parts` of their `width` show in turn, each for an equal share of `ms`,
 * the last to stay. The box moves left with its overflow hidden while what
 * is in it moves back as far, so nothing in it moves on screen. Mounted
 * afresh for each; whole at once with Reduce Motion.
 */
export function Reveal({
  width,
  parts,
  ms,
  style,
  children,
}: {
  width: number;
  parts: readonly number[];
  ms: number;
  style: StyleProp<ViewStyle>;
  children: ReactNode;
}) {
  const clock = useSpriteClock({
    ms,
    still: useReduceMotion(),
    once: true,
    rest: "end",
  });
  const covered = parts.map((part) => (1 - part) * width);
  const box = clock.interpolate(heldRange(covered.map((x) => -x)));
  const inside = clock.interpolate(heldRange(covered));

  return (
    <View pointerEvents="box-none" style={style}>
      <Animated.View
        pointerEvents="box-none"
        style={[styles.box, { transform: [{ translateX: box }] }]}
      >
        <Animated.View
          pointerEvents="box-none"
          style={[styles.inside, { transform: [{ translateX: inside }] }]}
        >
          {children}
        </Animated.View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { flex: 1, overflow: "hidden" },
  inside: { flex: 1 },
});
