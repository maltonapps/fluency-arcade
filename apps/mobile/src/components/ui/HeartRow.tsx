import { HEART_ROWS } from "@fluency-arcade/core/config/pixelArt";
import { Animated, StyleSheet, View } from "react-native";

import { keyframes } from "@/lib/pixelSteps";
import { useReduceMotion } from "@/lib/useReduceMotion";
import { useSpriteClock } from "@/lib/useSpriteClock";
import { colors, HEART_PX } from "@/theme/theme";

import { PixelArt } from "./PixelArt";

/** A full heart's one white pixel. */
const SHINE = ["0000000", "0100000"];

/** The web's `heartFlash`: 420 ms, a white heart on at 0% and 50%, off at 25% and 75%. */
const FLASH = { ms: 420, ...keyframes([0, 0.25, 0.5, 0.75, 1]) };
const FLASH_OPACITY = [1, 0, 1, 0, 0];
/** Reduce Motion: the web's `steadyFlash`, on for the same 420 ms. */
const STEADY = { ms: 420, ...keyframes([0, 1]) };
const STEADY_OPACITY = [1, 0];
/** The web's `heartJolt`: 420 ms, shaken about and settled from 80%. */
const JOLT = { ms: 420, ...keyframes([0, 0.15, 0.3, 0.45, 0.6, 0.8, 1]) };
const JOLT_X = [0, -4, 4, -3, 2, 0, 0];
const JOLT_Y = [0, -3, 2, 1, -2, 0, 0];
/** The web's `heartPulse`: 500 ms on a loop, a quarter bigger for its second half. */
const PULSE = { ms: 500, ...keyframes([0, 0.5, 1]) };
const PULSE_SCALE = [1, 1.25, 1];

/**
 * A row of pixel hearts: `count` full ones of `max`, the rest empty. Full
 * ones are the player's teal unless `color` says otherwise. The heart at
 * `breakingIndex` flashes and jolts, drawn afresh for each `fxKey`; the one
 * at `pulseIndex`, about to break, beats.
 */
export function HeartRow({
  count,
  max,
  label,
  color = colors.player,
  breakingIndex = null,
  fxKey = 0,
  pulseIndex = null,
  px = HEART_PX,
  gap = px * 1.5,
}: {
  count: number;
  max: number;
  label: string;
  color?: string;
  breakingIndex?: number | null;
  fxKey?: number;
  pulseIndex?: number | null;
  /** One pixel's size: smaller in a phone's game HUD. */
  px?: number;
  gap?: number;
}) {
  const still = useReduceMotion();

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={label}
      style={[styles.row, { gap }]}
    >
      {/* Index keys: the hearts are fixed while shown; a breaking one is drawn afresh. */}
      {Array.from({ length: max }, (_, i) =>
        i === breakingIndex ? (
          <BreakingHeart key={`b-${fxKey}`} still={still} px={px} />
        ) : (
          <PulsingHeart
            key={i}
            full={i < count}
            color={color}
            still={still || i !== pulseIndex}
            px={px}
          />
        ),
      )}
    </View>
  );
}

/** One heart, full (with its shine) or empty. */
function Heart({
  full,
  color,
  px,
}: {
  full: boolean;
  color: string;
  px: number;
}) {
  return (
    <>
      <PixelArt rows={HEART_ROWS} px={px} color={full ? color : colors.line} />
      {full && (
        <View style={StyleSheet.absoluteFill}>
          <PixelArt rows={SHINE} px={px} color="#fff" />
        </View>
      )}
    </>
  );
}

/** A heart that beats while `still` is false. */
function PulsingHeart({
  full,
  color,
  still,
  px,
}: {
  full: boolean;
  color: string;
  still: boolean;
  px: number;
}) {
  const clock = useSpriteClock({ ms: PULSE.ms, easing: PULSE.easing, still });
  const scale = clock.interpolate({
    inputRange: PULSE.inputRange,
    outputRange: PULSE_SCALE,
  });

  return (
    <Animated.View style={{ transform: [{ scale }] }}>
      <Heart full={full} color={color} px={px} />
    </Animated.View>
  );
}

/** The heart that just broke: empty, jolting under a white flash; a steady flash and no jolt with Reduce Motion. */
function BreakingHeart({ still, px }: { still: boolean; px: number }) {
  const flash = still ? STEADY : FLASH;
  const flashClock = useSpriteClock({
    ms: flash.ms,
    easing: flash.easing,
    still: false,
    once: true,
  });
  const joltClock = useSpriteClock({
    ms: JOLT.ms,
    easing: JOLT.easing,
    still,
    once: true,
    rest: "end",
  });
  const { inputRange } = JOLT;
  const jolt = {
    transform: [
      {
        translateX: joltClock.interpolate({ inputRange, outputRange: JOLT_X }),
      },
      {
        translateY: joltClock.interpolate({ inputRange, outputRange: JOLT_Y }),
      },
    ],
  };
  const opacity = flashClock.interpolate({
    inputRange: flash.inputRange,
    outputRange: still ? STEADY_OPACITY : FLASH_OPACITY,
  });

  return (
    <Animated.View style={jolt}>
      <Heart full={false} color={colors.line} px={px} />
      <Animated.View style={[StyleSheet.absoluteFill, { opacity }]}>
        <PixelArt rows={HEART_ROWS} px={px} color="#fff" />
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row" },
});
