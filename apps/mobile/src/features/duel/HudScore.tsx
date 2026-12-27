import { RULES } from "@fluency-arcade/core/config/game";
import { type DuelState, padScore } from "@fluency-arcade/core/game/duel";
import { useState } from "react";
import {
  Animated,
  type StyleProp,
  StyleSheet,
  Text,
  type TextStyle,
  View,
} from "react-native";
import { useTranslations } from "use-intl";

import { keyframes } from "@/lib/pixelSteps";
import { useReduceMotion } from "@/lib/useReduceMotion";
import { useSpriteClock } from "@/lib/useSpriteClock";
import { useTablet } from "@/lib/useTablet";
import { colors, fonts } from "@/theme/theme";

/**
 * The HUD's right end: a daily's or practice's tag, the best line, and the
 * score with the points just scored (or an arcade `combo`) beside it.
 * On a phone the lines sit beside the score, smaller (round 74's score, 26),
 * with the points or combo on a small row under them, so the HUD stays one
 * row high and fits 320dp.
 */
export function HudScore({
  state,
  arcade,
  combo,
}: {
  state: DuelState;
  arcade: boolean;
  combo: boolean;
}) {
  const t = useTranslations();
  const tablet = useTablet();
  const bestStyle = tablet ? styles.best : [styles.best, styles.phoneBest];
  const { outcome, phase, score, fxKey } = state;
  // The points just scored, shown by the score while the outcome holds.
  const scored =
    phase === "resolving" && outcome?.reason === "correct"
      ? outcome.points + (outcome.stageCleared ? RULES.stageBonus : 0)
      : null;

  // A phone's tag takes a small row under the lines, so the HUD row keeps
  // its width at 320dp (a ×2 beside the score squeezed STAGE and BEST).
  const tag = (
    <>
      {combo && state.combo > 1 && (
        <Text
          accessibilityLabel={t("arcade.comboAria", { n: state.combo })}
          style={[styles.combo, !tablet && styles.phoneTag]}
        >
          {t("arcade.combo", { n: state.combo })}
        </Text>
      )}
      {!combo && scored != null && (
        <PointsTag
          key={fxKey}
          label={t("pointsLabel", { points: scored })}
          phone={!tablet}
        />
      )}
    </>
  );

  return (
    <View style={[styles.scoreBox, !tablet && styles.phoneScoreBox]}>
      <View style={styles.lines}>
        {state.dailyTotal != null && (
          <Text style={bestStyle}>{t("daily.tag")}</Text>
        )}
        {state.practice && <Text style={bestStyle}>{t("practice.tag")}</Text>}
        <BestLine
          state={state}
          arcade={arcade}
          tablet={tablet}
          style={bestStyle}
        />
        {!tablet && tag}
      </View>
      <View style={styles.scoreRow}>
        {tablet && tag}
        <Text
          accessibilityLabel={`${t("score")} ${score}`}
          style={[styles.score, !tablet && styles.phoneScore]}
        >
          {padScore(score)}
        </Text>
      </View>
    </View>
  );
}

/**
 * Over the score: the account's best once read, an arcade game's stage
 * before it. An arcade game holds the best's room until then, so its stage
 * stays put (#1425). A phone stacks them, small (round 74's HUD).
 */
function BestLine({
  state,
  arcade,
  tablet,
  style,
}: {
  state: DuelState;
  arcade: boolean;
  tablet: boolean;
  style: StyleProp<TextStyle>;
}) {
  const t = useTranslations();
  // A tablet's line that still wraps (a long STAGE · BEST) stacks too, each on its own.
  const [wrapped, setWrapped] = useState(false);
  const unread = state.best == null;
  // A practice duel has no best to wait for.
  const best =
    (!unread || (arcade && !state.practice)) &&
    t("best", { score: padScore(state.best ?? 0) });
  const stage = t("arcade.stage", { stage: state.stage });

  if (arcade && (wrapped || !tablet)) {
    return (
      <>
        <Text style={style}>{stage}</Text>
        {best && <Text style={[style, unread && styles.unread]}>{best}</Text>}
      </>
    );
  }

  if (arcade) {
    return (
      <Text
        accessibilityLabel={unread ? stage : undefined}
        style={style}
        onTextLayout={(e) => {
          if (e.nativeEvent.lines.length > 1) {
            setWrapped(true);
          }
        }}
      >
        {stage}
        {best && (
          <Text style={unread && styles.unreadInline}>{` · ${best}`}</Text>
        )}
      </Text>
    );
  }

  return best && <Text style={style}>{best}</Text>;
}

/** The web's `tagIn`: 240 ms, rising 8 points into view in 3 steps. */
const TAG_IN = { ms: 240, ...keyframes([0, 1], 3) };

/** The points just scored, arriving beside the score; mounted afresh for each outcome. */
function PointsTag({ label, phone }: { label: string; phone: boolean }) {
  const still = useReduceMotion();
  const clock = useSpriteClock({
    ms: TAG_IN.ms,
    easing: TAG_IN.easing,
    still,
    once: true,
    rest: "end",
  });
  const { inputRange } = TAG_IN;
  const arriving = {
    opacity: clock.interpolate({ inputRange, outputRange: [0, 1] }),
    transform: [
      { translateY: clock.interpolate({ inputRange, outputRange: [8, 0] }) },
    ],
  };

  return (
    <Animated.Text style={[styles.points, phone && styles.phoneTag, arriving]}>
      {label}
    </Animated.Text>
  );
}

const styles = StyleSheet.create({
  scoreBox: {
    flexShrink: 1,
    minWidth: 0,
    alignItems: "flex-end",
    marginLeft: "auto",
  },
  phoneScoreBox: { flexDirection: "row", alignItems: "center", gap: 6 },
  lines: { flexShrink: 1, alignItems: "flex-end" },
  // The account's best score, over the score, once read.
  best: {
    fontFamily: fonts.pixel,
    fontSize: 13,
    letterSpacing: 1,
    color: colors.muted,
  },
  // Not read yet: unseen, and unheard by screen readers.
  unread: { opacity: 0 },
  // In the board's colour: text inside text takes no opacity, and Android drops a transparent colour on it.
  unreadInline: { color: colors.board },
  phoneBest: { fontSize: 11, lineHeight: 12 },
  scoreRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  points: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    fontFamily: fonts.pixelBold,
    fontSize: 20,
    color: colors.ink,
    backgroundColor: colors.player,
  },
  // An arcade game's combo beside the score, from two right in a row.
  combo: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    fontFamily: fonts.pixelBold,
    fontSize: 14,
    color: colors.ink,
    backgroundColor: colors.accent,
  },
  // A phone's points or combo, on its own row under the lines: small, so the
  // lines and it stay within the 44dp row.
  phoneTag: {
    marginTop: 1,
    paddingHorizontal: 4,
    paddingVertical: 1,
    fontSize: 11,
    lineHeight: 12,
  },
  score: {
    fontFamily: fonts.pixelBold,
    fontSize: 32,
    lineHeight: 34,
    fontVariant: ["tabular-nums"],
    color: colors.ink,
  },
  // A phone's score (round 74's slider).
  phoneScore: { fontSize: 26, lineHeight: 28 },
});
