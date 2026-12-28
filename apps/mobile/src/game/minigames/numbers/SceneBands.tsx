import { type DuelState, scoredPoints } from "@fluency-arcade/core/game/duel";
import { Animated, StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { Countdown } from "@/features/duel/Countdown";
import { keyframes } from "@/lib/pixelSteps";
import { useAnnounce } from "@/lib/useAnnounce";
import { useReduceMotion } from "@/lib/useReduceMotion";
import { useSpriteClock } from "@/lib/useSpriteClock";
import { colors, fonts } from "@/theme/theme";

import { GROUND, POINTS, pt } from "./sceneLayout";

/** The web's `rise`: a served traveller's points rise 6 art pixels into place in 4 steps. */
const RISE = { ms: 480, from: 6, ...keyframes([0, 1], 4) };

/** The web's `bandIn` for RUSH HOUR: opening out from a fifth of its height in 3 steps. */
const RUSH_IN = { ms: 240, from: 0.2, ...keyframes([0, 1], 3) };

/** A value that plays once from `from` to `to` in a keyframe animation's steps, still with Reduce Motion. */
function useOnce({ ms, from, easing, inputRange }: typeof RISE, to: number) {
  const still = useReduceMotion();
  const clock = useSpriteClock({ ms, easing, still, once: true, rest: "end" });

  return clock.interpolate({ inputRange, outputRange: [from, to] });
}

/** The points a served traveller brought, by them, with the combo; mounted afresh for each outcome. */
export function Points({ state }: { state: DuelState }) {
  const { phase, outcome, fxKey } = state;

  if (phase !== "resolving" || outcome?.reason !== "correct") {
    return null;
  }

  return <Rising key={fxKey} state={state} />;
}

function Rising({ state }: { state: DuelState }) {
  const t = useTranslations();
  const { outcome, combo } = state;
  const translateY = useOnce({ ...RISE, from: pt(RISE.from) }, 0);

  return (
    <Animated.View
      aria-hidden
      style={[styles.points, { transform: [{ translateY }] }]}
    >
      <Text style={styles.pointsText}>
        {outcome && t("pointsLabel", { points: scoredPoints(outcome) })}
      </Text>
      {combo > 1 && (
        <Text style={styles.combo}>{t("arcade.combo", { n: combo })}</Text>
      )}
    </Animated.View>
  );
}

/** Over the scene: the countdown as the shutter goes up, and RUSH HOUR when a stage is cleared. */
export function SceneBands({ state }: { state: DuelState }) {
  const { phase, count, outcome } = state;

  return (
    <>
      {phase === "countdown" && (
        <View pointerEvents="none" style={styles.overlay}>
          <Countdown count={count} light />
        </View>
      )}
      {phase === "resolving" && outcome?.stageCleared && (
        <RushHour stage={state.stage} />
      )}
    </>
  );
}

/** RUSH HOUR's band: the next stage, with less patience. */
function RushHour({ stage }: { stage: number }) {
  const t = useTranslations();
  const scaleY = useOnce(RUSH_IN, 1);
  const line = t("numbers.rushHourLine", { stage: stage + 1 });

  useAnnounce(`${t("numbers.rushHour")}. ${line}`);

  return (
    <Animated.View
      accessible
      accessibilityLiveRegion="assertive"
      style={[styles.rush, { transform: [{ scaleY }] }]}
    >
      <Text style={styles.rushTitle}>{t("numbers.rushHour")}</Text>
      <Text style={styles.rushLine}>{line}</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  points: {
    position: "absolute",
    top: pt(GROUND.above + POINTS.top),
    left: pt(POINTS.left),
    zIndex: 12,
  },
  pointsText: {
    fontFamily: fonts.pixelBold,
    fontSize: 30,
    lineHeight: 30,
    color: colors.accent,
    textShadowColor: colors.night,
    textShadowOffset: { width: 3, height: 3 },
  },
  combo: {
    fontFamily: fonts.pixelBold,
    fontSize: 16,
    color: colors.board,
    textShadowColor: colors.night,
    textShadowOffset: { width: 3, height: 3 },
  },
  overlay: {
    ...StyleSheet.absoluteFill,
    zIndex: 13,
    alignItems: "center",
    justifyContent: "center",
  },
  rush: {
    position: "absolute",
    top: 6,
    right: 0,
    left: 0,
    zIndex: 12,
    alignItems: "center",
    gap: 5,
    paddingTop: 8,
    paddingBottom: 7,
    backgroundColor: colors.ink,
    borderTopWidth: 4,
    borderBottomWidth: 4,
    borderColor: colors.accent,
  },
  rushTitle: {
    fontFamily: fonts.pixelBold,
    fontSize: 34,
    letterSpacing: 5,
    color: colors.accent,
    textShadowColor: colors.night,
    textShadowOffset: { width: 3, height: 3 },
  },
  rushLine: {
    fontFamily: fonts.pixelBold,
    fontSize: 15,
    letterSpacing: 2,
    color: colors.board,
  },
});
