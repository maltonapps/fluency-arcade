import {
  type DailyStatus,
  timeLeftInDay,
  utcDay,
} from "@fluency-arcade/core/features/daily/daily";
import { useState } from "react";
import { Animated, StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { LEAST_FONT } from "@/lib/fitStep";
import { useClock } from "@/lib/useClock";
import { useReduceMotion } from "@/lib/useReduceMotion";
import { useSpriteClock } from "@/lib/useSpriteClock";
import { useWide } from "@/lib/WideScreen";
import { colors, fonts, pixelShadow } from "@/theme/theme";

import type { DailyLoad } from "./DailyResult";
import { StreakFlame } from "./StreakFlame";
import { WeekStrip } from "./WeekStrip";

/** The web's `appear` on DAY n (dailyDone.module.css): it shows 300ms in, as the flame starts growing. */
const DAY_DELAY_MS = 300;

/** The card's desktop styles over its own: the website's, whose edges and shadow keep one size at every step. */
function useCardStyles() {
  const wide = useWide();

  if (!wide) {
    return { wide: false };
  }

  const box = [wideStyles.card, { borderWidth: 3 / wide.s }];

  return {
    wide: true,
    box,
    live: [...box, { boxShadow: pixelShadow(5 / wide.s, colors.ink) }],
    // The website's 10, never under the least size.
    small: {
      fontSize: Math.max(10, LEAST_FONT / wide.s),
      letterSpacing: 1.5,
    },
  };
}

/** The card for a streak that loaded: the flame grows in, then DAY n, then today's square lights. */
function StreakCard({ status }: { status: DailyStatus }) {
  const t = useTranslations();
  const card = useCardStyles();
  const reduce = useReduceMotion();
  // The flame, DAY n and today's square share one start, the flame sheet's load (the web's shared delays).
  const [loaded, setLoaded] = useState(false);
  // ms 1: the web's `1ms step-start`, a jump after the delay.
  const appear = useSpriteClock({
    ms: 1,
    delayMs: DAY_DELAY_MS,
    once: true,
    still: reduce || !loaded,
    rest: reduce ? "end" : "start",
  });

  return (
    <View style={[styles.card, styles.cardLive, card.live]}>
      <StreakFlame loaded={loaded} onLoad={() => setLoaded(true)} />
      <View style={styles.cardText}>
        <Animated.Text
          style={[styles.day, card.wide && wideStyles.day, { opacity: appear }]}
        >
          {t("daily.day", { n: status.streak })}
        </Animated.Text>
        <WeekStrip status={status} loaded={loaded} />
      </View>
    </View>
  );
}

/**
 * DAILY DONE's gold streak card (round 69, Dd69FinalPhone) and NEXT DAILY
 * IN under it. The card has one size in every state, so nothing moves:
 * empty while the streak loads, then its motion; offline, dashed and grey
 * with DAY –; for a run that crossed midnight, the day-changed note, with
 * the countdown hidden and its space kept.
 */
export function DailyStreak({ load }: { load: DailyLoad | undefined }) {
  const t = useTranslations();
  const card = useCardStyles();
  const now = new Date(useClock());

  const status = load?.status;
  const dayChanged = status != null && !status.doneToday;
  // Counted to the end of the run's day; once it's over, the next daily is open and the line hides.
  const left = timeLeftInDay(status?.day ?? utcDay(now), now);
  const noCountdown = dayChanged || left === null;

  return (
    <View>
      {status === undefined ? (
        <View style={[styles.card, styles.cardLive, card.live]} />
      ) : status === null ? (
        <View style={[styles.card, styles.cardOffline, card.box]}>
          <StreakFlame dim />
          <View style={styles.cardText}>
            <Text
              style={[
                styles.day,
                card.wide && wideStyles.day,
                styles.offlineInk,
              ]}
            >
              {t("daily.dayNone")}
            </Text>
            <Text style={[styles.offline, card.small]}>
              {t("daily.offline")}
            </Text>
          </View>
        </View>
      ) : dayChanged ? (
        <View style={[styles.card, styles.cardChanged, card.box]}>
          <StreakFlame dim />
          <Text style={[styles.note, card.wide && wideStyles.note]}>
            {t("daily.dayChanged")}
          </Text>
        </View>
      ) : (
        <StreakCard status={status} />
      )}
      <Text
        aria-hidden={noCountdown}
        style={[
          styles.next,
          card.wide && wideStyles.next,
          noCountdown && styles.hidden,
        ]}
      >
        {left ? t("daily.nextIn", left) : " "}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    height: 84,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 3,
    borderColor: colors.ink,
  },
  cardLive: {
    backgroundColor: colors.accent,
    boxShadow: pixelShadow(5, colors.ink),
  },
  // Offline: dashed and grey, no shadow.
  cardOffline: {
    backgroundColor: colors.track,
    borderStyle: "dashed",
    borderColor: colors.trackEdge,
  },
  // The day changed: the note on the board's white.
  cardChanged: { backgroundColor: colors.board },
  cardText: { flex: 1, minWidth: 0 },
  day: {
    marginBottom: 8,
    fontFamily: fonts.pixelBold,
    fontSize: 24,
    lineHeight: 24,
    letterSpacing: 2,
    color: colors.ink,
  },
  offlineInk: { color: colors.muted },
  offline: {
    marginTop: 6,
    fontFamily: fonts.pixelBold,
    fontSize: 12,
    letterSpacing: 0.5,
    color: colors.muted,
  },
  note: {
    flexShrink: 1,
    fontFamily: fonts.words,
    fontSize: 15,
    lineHeight: 19,
    color: colors.ink,
  },
  next: {
    marginTop: 8,
    fontFamily: fonts.pixelBold,
    fontSize: 13,
    letterSpacing: 2,
    color: colors.muted,
  },
  // The countdown's space, kept while it's hidden.
  hidden: { opacity: 0 },
});

/** The desktop sizes over `styles`. */
const wideStyles = StyleSheet.create({
  card: {
    gap: 16,
    width: 330,
    height: 92,
    paddingHorizontal: 18,
    paddingVertical: 12,
  },
  day: { fontSize: 26, lineHeight: 26 },
  note: { fontSize: 14, lineHeight: 17.5 },
  next: { fontSize: 11.5, textAlign: "right" },
});
