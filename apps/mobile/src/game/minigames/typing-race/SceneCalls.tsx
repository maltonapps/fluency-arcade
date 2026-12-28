import type { ReactNode } from "react";
import { Animated, StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { Zoomed } from "@/components/Zoomed";
import { keyframes } from "@/lib/pixelSteps";
import { useAnnounce } from "@/lib/useAnnounce";
import { useReduceMotion } from "@/lib/useReduceMotion";
import { useSpriteClock } from "@/lib/useSpriteClock";
import { useWide } from "@/lib/WideScreen";
import { colors, fonts, pixelShadow } from "@/theme/theme";

import { useSceneArt } from "./useSceneArt";

/** The web's `chipIn`: the streak chip pops in big, settles, and fades at the end of its 1.5 s. */
const CHIP_IN = { ms: 1_500, ...keyframes([0, 0.08, 0.16, 0.9, 1]) };

/** Where the calls sit over Stik's shoulder on a phone and in a desktop's wider scene, in art pixels from him and from the bottom. */
const CALLS = {
  phone: { band: "22%", streak: { x: 34, y: 66 }, pop: { x: 54, y: 66 } },
  wide: { band: "30%", streak: { x: 60, y: 40 }, pop: { x: 66, y: 76 } },
} as const;

/**
 * A call over Stik's shoulder, `at` art pixels from him, as on
 * the web, or as far right as fits in a narrower scene (a 320-wide phone),
 * where its room before it gives way.
 */
function Shoulder({
  at,
  most,
  children,
}: {
  at: { x: number; y: number };
  /** How high it may sit, so a short scene keeps it inside. */
  most: number;
  children: ReactNode;
}) {
  const { pt, stikX } = useSceneArt();
  const bottom = Math.max(0, Math.min(pt(at.y), most));

  return (
    <View style={[styles.shoulder, { bottom }]}>
      <View style={{ width: pt(stikX + at.x), flexShrink: 1 }} />
      <Zoomed>{children}</Zoomed>
    </View>
  );
}

/**
 * ×5 STREAK, tilted, popping in over Stik's shoulder. With Reduce Motion it
 * rests at the web's base style, full size, not the pop's first frame.
 */
function StreakChip({ n }: { n: number }) {
  const t = useTranslations();
  const still = useReduceMotion();
  const clock = useSpriteClock({
    ms: CHIP_IN.ms,
    easing: CHIP_IN.easing,
    once: true,
    still,
  });
  const read = (outputRange: number[]) =>
    clock.interpolate({ inputRange: CHIP_IN.inputRange, outputRange });

  return (
    <Animated.Text
      style={[
        styles.streak,
        still
          ? { opacity: 1, transform: [{ rotate: "-3deg" }] }
          : {
              opacity: read([1, 1, 1, 1, 0]),
              transform: [
                { rotate: "-3deg" },
                { scale: read([0.6, 1.2, 1, 1, 1]) },
              ],
            },
      ]}
    >
      {t("race.streak", { n })}
    </Animated.Text>
  );
}

/**
 * What the scene calls out, read out as it shows: STEEPER! across it at a
 * checkpoint, the streak chip, and CAUGHT! over Stik's shoulder. `height`
 * is the scene's, so a short scene keeps the chip and CAUGHT! inside it.
 */
export function SceneCalls({
  steeper,
  streak,
  popped,
  height,
}: {
  steeper: number;
  streak: number;
  popped: boolean;
  height: number;
}) {
  const t = useTranslations();
  const calls = CALLS[useWide() ? "wide" : "phone"];

  useAnnounce(
    popped
      ? t("race.caughtPop")
      : steeper > 0
        ? `${t("race.steeper")} ${t("race.checkpoint", { n: steeper })}`
        : streak > 0
          ? t("race.streak", { n: streak })
          : undefined,
  );

  return (
    <View
      accessibilityLiveRegion="polite"
      pointerEvents="none"
      style={styles.calls}
    >
      {steeper > 0 && (
        // Part of the way down the scene, as on the web, or higher in a short scene so the band stays whole.
        <View style={styles.bandSlot}>
          <View style={[styles.bandAbove, { height: calls.band }]} />
          <View style={styles.band}>
            <Zoomed>
              <Text style={styles.bandTitle}>{t("race.steeper")}</Text>
              <Text style={styles.bandLine}>
                {t("race.checkpoint", { n: steeper })}
              </Text>
            </Zoomed>
          </View>
        </View>
      )}
      {streak > 0 && (
        <Shoulder at={calls.streak} most={height - 70}>
          <StreakChip key={streak} n={streak} />
        </Shoulder>
      )}
      {popped && (
        <Shoulder at={calls.pop} most={height - 84}>
          <Text style={styles.pop}>{t("race.caughtPop")}</Text>
        </Shoulder>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  calls: { ...StyleSheet.absoluteFill, zIndex: 7 },
  bandSlot: { ...StyleSheet.absoluteFill },
  bandAbove: { flexShrink: 1 },
  // Its lines wrap in a longer language rather than run off a narrow phone.
  band: {
    alignItems: "center",
    paddingHorizontal: 12,
    paddingTop: 14,
    paddingBottom: 16,
    backgroundColor: colors.ink,
    boxShadow: `0 6px 0 ${colors.night}`,
  },
  bandTitle: {
    fontFamily: fonts.pixelBold,
    fontSize: 40,
    letterSpacing: 6,
    color: colors.accent,
    textAlign: "center",
  },
  bandLine: {
    fontFamily: fonts.pixel,
    fontSize: 15,
    letterSpacing: 2,
    color: colors.board,
    textAlign: "center",
  },
  // Clear of the scene's right edge by the chip's shadow.
  shoulder: {
    position: "absolute",
    left: 0,
    right: 6,
    flexDirection: "row",
    alignItems: "flex-end",
  },
  streak: {
    flexShrink: 0,
    paddingTop: 2,
    paddingHorizontal: 10,
    paddingBottom: 4,
    fontFamily: fonts.pixelBold,
    fontSize: 20,
    letterSpacing: 2,
    color: colors.ink,
    backgroundColor: colors.accent,
    borderWidth: 3,
    borderColor: colors.ink,
    boxShadow: pixelShadow(3, colors.ink),
  },
  pop: {
    flexShrink: 0,
    paddingTop: 4,
    paddingHorizontal: 10,
    paddingBottom: 6,
    fontFamily: fonts.pixelBold,
    fontSize: 24,
    letterSpacing: 2,
    color: colors.rivalInk,
    backgroundColor: colors.board,
    borderWidth: 3,
    borderColor: colors.night,
    boxShadow: pixelShadow(3, colors.night),
  },
});
