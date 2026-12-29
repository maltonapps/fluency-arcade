import {
  type DailyStatus,
  weekStrip,
} from "@fluency-arcade/core/features/daily/daily";
import { Animated, StyleSheet, Text, View } from "react-native";
import { useFormatter } from "use-intl";

import { LEAST_FONT } from "@/lib/fitStep";
import { useReduceMotion } from "@/lib/useReduceMotion";
import { useSpriteClock } from "@/lib/useSpriteClock";
import { useWide } from "@/lib/WideScreen";
import { colors, fonts } from "@/theme/theme";

const DAY_MS = 24 * 60 * 60 * 1000;
/** The web's `todayLights` (dailyDone.module.css): today's square lights 1100ms in, once the flame and DAY n are in. */
const LIGHTS_DELAY_MS = 1100;

/** The week's days still to come, in darker golds (`dailyDone.module.css` `.streak`). */
const LATER = { fill: "#ffe27a", edge: "#c9a21c", ink: "#a9861a" };

/**
 * The seven-day strip, Monday first: the streak's days lit, today ringed
 * in white with a white core, the rest of the week to come. Today's square
 * starts pale and lights 1100ms in (at once under Reduce Motion), over the
 * pale square, so nothing moves. Decorative: DAY n says the streak.
 */
export function WeekStrip({
  status,
  loaded,
}: {
  status: DailyStatus;
  /** The flame's sheet has loaded: the lights are timed from it. */
  loaded: boolean;
}) {
  const format = useFormatter();
  const reduce = useReduceMotion();
  const wide = useWide();
  // The website's edges keep one size at every step.
  const edge = EDGE / (wide?.s ?? 1);
  const out = -2 * edge;
  // ms 1: the web's `1ms step-start`, a jump after the delay.
  const lights = useSpriteClock({
    ms: 1,
    delayMs: LIGHTS_DELAY_MS,
    once: true,
    still: reduce || !loaded,
    rest: reduce ? "end" : "start",
  });

  const strip = weekStrip(status.day, status.streak);
  const monday =
    Date.parse(`${status.day}T00:00:00Z`) - strip.indexOf("now") * DAY_MS;

  return (
    <View aria-hidden style={styles.week}>
      {/* Index keys: the strip is fixed while shown, Monday to Sunday. */}
      {strip.map((day, i) => (
        <View key={i} style={[styles.weekDay, wide && wideStyles.weekDay]}>
          <View
            style={[
              styles.square,
              { borderWidth: edge },
              day === "lit" && styles.lit,
              day === "later" && styles.later,
              day === "now" && styles.now,
            ]}
          >
            {day === "now" && (
              <>
                <Animated.View
                  style={[
                    styles.ring,
                    { top: out, right: out, bottom: out, left: out },
                    { padding: edge, opacity: lights },
                  ]}
                >
                  <View
                    style={[styles.fill, { borderWidth: edge }, styles.lit]}
                  />
                </Animated.View>
                {/* The core shows from the start; only the fill and ring light (the web's `todayLights`). */}
                <View style={styles.core} />
              </>
            )}
          </View>
          <Text
            style={[
              styles.letter,
              // The website's 10, never under the least size.
              wide && { fontSize: Math.max(10, LEAST_FONT / wide.s) },
              day === "later" && styles.laterInk,
            ]}
          >
            {format.dateTime(new Date(monday + i * DAY_MS), {
              weekday: "narrow",
              timeZone: "UTC",
            })}
          </Text>
        </View>
      ))}
    </View>
  );
}

const SQUARE = 22;
/** Its edge, and today's white ring outside it. */
const EDGE = 3;

const styles = StyleSheet.create({
  week: { flexDirection: "row", gap: 6 },
  // Each day shares the strip's width, up to the web's 22-point square, so the week fits a 320-point phone.
  weekDay: { flex: 1, maxWidth: SQUARE, alignItems: "center", gap: 4 },
  square: {
    width: "100%",
    aspectRatio: 1,
    backgroundColor: colors.accentPale,
    borderColor: colors.ink,
  },
  lit: { backgroundColor: colors.flame },
  later: { backgroundColor: LATER.fill, borderColor: LATER.edge },
  // Today lit, over its pale square: ringed in white outside the ink edge (the web's box-shadow), with a white core.
  ring: {
    position: "absolute",
    backgroundColor: colors.board,
  },
  fill: { flex: 1, borderColor: colors.ink },
  now: { alignItems: "center", justifyContent: "center" },
  core: { width: 5, height: 5, backgroundColor: colors.board },
  letter: {
    fontFamily: fonts.pixelBold,
    fontSize: 12,
    color: colors.ink,
  },
  laterInk: { color: LATER.ink },
});

/** The desktop sizes over `styles`. */
const wideStyles = StyleSheet.create({
  weekDay: { flex: 0, flexBasis: 18, width: 18 },
});
