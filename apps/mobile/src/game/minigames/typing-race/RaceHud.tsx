import { CLOCK_ROWS } from "@fluency-arcade/core/config/pixelArt";
import {
  clockText,
  raceScore,
  type RaceState,
} from "@fluency-arcade/core/game/minigames/typing-race/race";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import { useTranslations } from "use-intl";

import { CappedText } from "@/components/ui/CappedText";
import { PixelArt } from "@/components/ui/PixelArt";
import { HUD_FIXED, HudRow } from "@/features/duel/DuelFrame";
import { isNarrow, textScaleIn } from "@/lib/narrowText";
import { useTablet } from "@/lib/useTablet";
import { colors, fonts } from "@/theme/theme";

/** A longer unit (Polish SŁÓW/MIN) leaves the best no room under the accuracy on any phone. */
const SHORT_UNIT = 3;

/**
 * The run's HUD, between BACK and sound (board Av61A): time survived (#923),
 * WPM so far and accuracy, then the account's best; smaller on a phone
 * (round 74's score, 26), with the best under the accuracy. A narrow
 * phone's figures are smaller still, over the best on a line of its own,
 * and a long unit goes under its figure, so the sound button stays clear.
 */
export function RaceHud({
  state,
  now,
  secondsSurvived,
}: {
  state: RaceState;
  /** The clock's last tick, for the WPM over the run so far. */
  now: number;
  secondsSurvived: number;
}) {
  const t = useTranslations();
  const tablet = useTablet();
  const { wpm, accuracy } = raceScore(state, now);
  const { width, fontScale } = useWindowDimensions();
  const maxScale = textScaleIn(width, HUD_FIXED);
  const unit = t("race.wpm");
  const narrow =
    !tablet &&
    (unit.length > SHORT_UNIT ||
      isNarrow(width, Math.min(fontScale, maxScale)));
  const value = [
    styles.value,
    !tablet && styles.phoneValue,
    narrow && styles.narrowValue,
  ];
  const best = state.best != null && (
    <CappedText maxScale={maxScale} style={styles.best}>
      {t("race.best", { n: state.best })}
    </CappedText>
  );

  return (
    <HudRow>
      <View style={styles.left}>
        <View style={styles.stats}>
          <View
            accessible
            accessibilityRole="timer"
            accessibilityLabel={t("race.timeSurvivedAria", {
              n: secondsSurvived,
            })}
            style={styles.stat}
          >
            <PixelArt rows={CLOCK_ROWS} px={2} color={colors.ink} />
            <CappedText maxScale={maxScale} style={value}>
              {clockText(secondsSurvived)}
            </CappedText>
          </View>
          <View
            accessible
            accessibilityLabel={t("race.wpmAria", { n: wpm })}
            style={[styles.stat, styles.wpm]}
          >
            <CappedText maxScale={maxScale} style={value}>
              {wpm}
            </CappedText>
            <CappedText maxScale={maxScale} style={styles.unit}>
              {unit}
            </CappedText>
          </View>
          <View style={[styles.right, !narrow && styles.shrinks]}>
            <CappedText
              accessibilityLabel={t("race.accuracyAria", { n: accuracy })}
              maxScale={maxScale}
              style={[value, tablet ? styles.accuracy : styles.phoneAccuracy]}
            >
              {t("race.accuracy", { n: accuracy })}
            </CappedText>
            {!tablet && !narrow && best}
          </View>
        </View>
        {narrow && best}
      </View>
      {tablet && best}
    </HudRow>
  );
}

const styles = StyleSheet.create({
  left: { flex: 1 },
  stats: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  stat: { flexDirection: "row", alignItems: "center", gap: 8 },
  // Its unit goes under the figure when the row is short of room.
  wpm: { flexShrink: 1, flexWrap: "wrap", rowGap: 0 },
  value: {
    fontFamily: fonts.pixelBold,
    fontSize: 30,
    lineHeight: 34,
    fontVariant: ["tabular-nums"],
    color: colors.ink,
  },
  unit: {
    fontFamily: fonts.pixel,
    fontSize: 13,
    letterSpacing: 1,
    color: colors.muted,
  },
  right: { alignItems: "flex-end" },
  // The best under the accuracy wraps when the row is short of room.
  shrinks: { flexShrink: 1 },
  best: {
    fontFamily: fonts.pixel,
    fontSize: 11,
    letterSpacing: 1,
    color: colors.muted,
    textAlign: "right",
  },
  phoneValue: { fontSize: 22, lineHeight: 26 },
  narrowValue: { fontSize: 20, lineHeight: 24 },
  // As wide as 100%, so the row doesn't move as the accuracy changes.
  accuracy: { minWidth: 76, textAlign: "right" },
  phoneAccuracy: { minWidth: 56, textAlign: "right" },
});
