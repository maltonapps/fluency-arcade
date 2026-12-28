import { AVALANCHE } from "@fluency-arcade/core/config/game";
import { Animated, StyleSheet, View } from "react-native";
import { useTranslations } from "use-intl";

import { Zoomed } from "@/components/Zoomed";
import { keyframes } from "@/lib/pixelSteps";
import { useReduceMotion } from "@/lib/useReduceMotion";
import { useSpriteClock } from "@/lib/useSpriteClock";
import { BORDER, colors } from "@/theme/theme";

import { useSceneArt } from "./useSceneArt";

const PIPS = Array.from({ length: AVALANCHE.maxLead }, (_, i) => i);

/** One pip, and the room between two. */
const PIP = 20;
const GAP = 5;

/** Room for the meter at any size, centred over a point. */
const ROOM = 400;

/** The web's `pipBlink`: lit pips red, then white, every 400 ms while the snow is close. */
const BLINK = { ms: 400, ...keyframes([0, 0.5, 1]) };
/** The web's `pipMissed`: the pip a right word would have lit flashes red twice over 700 ms. */
const MISSED = { ms: 700, ...keyframes([0, 0.25, 0.5, 0.75, 1]) };

/** Red over a pip, shown by `opacity`. */
function Red({
  opacity,
}: {
  opacity: Animated.AnimatedInterpolation<number> | number;
}) {
  return <Animated.View style={[styles.red, { opacity }]} />;
}

/** A lit pip blinking red and white while the snow is close; steady red with Reduce Motion. */
function DangerPip() {
  const reduceMotion = useReduceMotion();
  const clock = useSpriteClock({
    ms: BLINK.ms,
    easing: BLINK.easing,
    still: reduceMotion,
  });

  return (
    <View style={styles.pip}>
      <Red
        opacity={
          reduceMotion
            ? 1
            : clock.interpolate({
                inputRange: BLINK.inputRange,
                outputRange: [1, 0, 1],
              })
        }
      />
    </View>
  );
}

/** The pip a wrong word cost, flashing red over its own colour; steady red with Reduce Motion. */
function MissedPip({ lit }: { lit: boolean }) {
  const reduceMotion = useReduceMotion();
  const clock = useSpriteClock({
    ms: MISSED.ms,
    easing: MISSED.easing,
    once: true,
    still: reduceMotion,
  });

  return (
    <View style={[styles.pip, lit && styles.lit]}>
      <Red
        opacity={
          reduceMotion
            ? 1
            : clock.interpolate({
                inputRange: MISSED.inputRange,
                outputRange: [1, 0, 1, 0, 0],
              })
        }
      />
    </View>
  );
}

/**
 * Avalanche run's lead meter (the web's `LeadMeter`, #940): a pip for each
 * word Stik is ahead of the snow. Lit pips blink red while the snow is
 * close; after a wrong word the pip a right one would have lit flashes red.
 * Pips only: the name is for screen readers (#962). `slip` is the wrong
 * word's count, so each one flashes anew. It sits over the slope ahead of the
 * wave, centred on Stik.
 */
export function LeadMeter({
  pips,
  danger,
  slip,
  height,
}: {
  pips: number;
  danger: boolean;
  slip: number | null;
  /** The scene's height, so a short one keeps the meter inside. */
  height: number;
}) {
  const t = useTranslations();
  const { pt, stikX } = useSceneArt();
  const missed = Math.min(pips, AVALANCHE.maxLead - 1);

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={t("race.leadAria", {
        n: pips,
        max: AVALANCHE.maxLead,
      })}
      style={[
        styles.place,
        {
          bottom: Math.max(0, Math.min(pt(100), height - 40)),
          left: pt(stikX + 28) - ROOM / 2,
        },
      ]}
    >
      <Zoomed>
        <View style={styles.meter}>
          {PIPS.map((i) =>
            i < pips && danger ? (
              <DangerPip key={i} />
            ) : slip != null && i === missed ? (
              <MissedPip key={`${String(i)}-${String(slip)}`} lit={i < pips} />
            ) : (
              <View key={i} style={[styles.pip, i < pips && styles.lit]} />
            ),
          )}
        </View>
      </Zoomed>
    </View>
  );
}

const styles = StyleSheet.create({
  place: { position: "absolute", zIndex: 7, width: ROOM, alignItems: "center" },
  meter: { flexDirection: "row", gap: GAP },
  pip: {
    width: PIP,
    height: PIP,
    backgroundColor: colors.board,
    borderWidth: BORDER,
    borderColor: colors.ink,
  },
  lit: { backgroundColor: colors.player },
  red: { flex: 1, backgroundColor: colors.rival },
});
