import type { DuelState } from "@fluency-arcade/core/game/duel";
import { type ReactNode, useState } from "react";
import { Animated, StyleSheet, type TextLayoutEvent } from "react-native";

import { keyframes } from "@/lib/pixelSteps";
import { useReduceMotion } from "@/lib/useReduceMotion";
import { useSpriteClock } from "@/lib/useSpriteClock";
import { useWide } from "@/lib/WideScreen";

import { ComebackSparks } from "./ComebackSparks";

/** The web's `promptHit`: 420 ms, hopping up and down by 80%. */
const HIT = {
  ms: 420,
  ...keyframes([0, 0.2, 0.4, 0.6, 0.8, 1]),
  axis: "translateY",
  values: [0, -12, -16, -6, 0, 0],
} as const;
/** The web's `promptMiss`: 420 ms, shaking side to side until 80%. */
const MISS = {
  ms: 420,
  ...keyframes([0, 0.15, 0.3, 0.45, 0.6, 0.8, 1]),
  axis: "translateX",
  values: [0, -6, 6, -5, 5, 0, 0],
} as const;

/** Around the prompt, mounted afresh for each outcome (keyed on `fxKey`): its hit or miss, and a comeback's sparks `em` apart. Still, with no sparks, with Reduce Motion. `besideIt` takes what is left of a row beside a speaker, on a desktop no more than its words. */
export function PromptFx({
  state: { outcome, phase },
  em,
  besideIt = false,
  children,
}: {
  state: DuelState;
  em: number;
  besideIt?: boolean;
  children: ReactNode;
}) {
  const reduceMotion = useReduceMotion();
  const wide = useWide() !== null;
  // Whose heart broke picks the motion.
  const landed =
    outcome?.loser === "rival" ? HIT : outcome?.loser === "you" ? MISS : null;
  const comeback = phase === "resolving" && outcome?.comeback;
  const still = reduceMotion || !landed;
  const moving = landed ?? HIT;
  const clock = useSpriteClock({
    ms: moving.ms,
    easing: moving.easing,
    still,
    once: true,
    rest: "end",
  });
  const offset = clock.interpolate({
    inputRange: moving.inputRange,
    outputRange: [...moving.values],
  });

  return (
    <Animated.View
      style={[
        styles.fx,
        besideIt && (wide ? styles.wideBesideIt : styles.besideIt),
        {
          transform: [
            moving.axis === "translateY"
              ? { translateY: offset }
              : { translateX: offset },
          ],
        },
      ]}
    >
      {children}
      {comeback && !reduceMotion && <ComebackSparks em={em} />}
    </Animated.View>
  );
}

/**
 * The size a prompt drawn at `size` with `adjustsFontSizeToFit` ended up at,
 * from its first line's ascender and descender (the font's height, about
 * its size), never above `size`; for its sparks, which the web spreads in
 * ems of the fitted prompt. Give `onTextLayout` to the prompt's text.
 */
export function useFittedSize(size: number) {
  const [fitted, setFitted] = useState(size);
  const onTextLayout = ({ nativeEvent: { lines } }: TextLayoutEvent) => {
    const line = lines.at(0);

    if (line) {
      setFitted(Math.min(size, line.ascender + Math.abs(line.descender)));
    }
  };

  return { fitted, onTextLayout };
}

const styles = StyleSheet.create({
  fx: { alignSelf: "stretch" },
  besideIt: { flex: 1 },
  wideBesideIt: { flexShrink: 1 },
});
