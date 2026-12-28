import {
  clockText,
  raceScore,
  type RaceState,
} from "@fluency-arcade/core/game/minigames/typing-race/race";
import { StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { PixelArt } from "@/components/ui/PixelArt";
import { Zoomed } from "@/components/Zoomed";
import { colors, fonts } from "@/theme/theme";

/** The website's clock beside the time survived. */
const CLOCK = [
  "000111000",
  "011000110",
  "100010001",
  "100010001",
  "100011101",
  "100000001",
  "100000001",
  "011000110",
  "000111000",
] as const;

/** A desktop's HUD, as the website's: time survived, WPM so far and accuracy at the left, the account's best at the right. BACK and sound are in the bar above the board. */
export function WideRaceHud({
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
  const { wpm, accuracy } = raceScore(state, now);

  return (
    <Zoomed style={styles.hud}>
      <View style={styles.stats}>
        <View
          accessibilityRole="timer"
          accessibilityLabel={t("race.timeSurvivedAria", {
            n: secondsSurvived,
          })}
          style={styles.stat}
        >
          <PixelArt rows={CLOCK} px={23 / 9} color={colors.ink} />
          <Text style={[styles.value, styles.time]}>
            {clockText(secondsSurvived)}
          </Text>
        </View>
        <View
          accessibilityRole="image"
          accessibilityLabel={t("race.wpmAria", { n: wpm })}
          style={styles.stat}
        >
          <Text style={[styles.value, styles.wpm]}>{wpm}</Text>
          <Text style={styles.unit}>{t("race.wpm")}</Text>
        </View>
        <View
          accessibilityRole="image"
          accessibilityLabel={t("race.accuracyAria", { n: accuracy })}
        >
          <Text style={[styles.value, styles.accuracy]}>
            {t("race.accuracy", { n: accuracy })}
          </Text>
        </View>
      </View>
      {state.best != null && (
        <Text style={styles.best}>{t("race.best", { n: state.best })}</Text>
      )}
    </Zoomed>
  );
}

const styles = StyleSheet.create({
  hud: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    paddingTop: 13,
    paddingHorizontal: 20,
    paddingBottom: 12,
  },
  stats: { flexDirection: "row", alignItems: "center", gap: 33 },
  stat: { flexDirection: "row", alignItems: "center", gap: 8 },
  value: {
    fontFamily: fonts.pixelBold,
    fontSize: 32,
    lineHeight: 32,
    color: colors.ink,
  },
  // Fixed widths, so nothing beside them moves as the numbers change.
  time: { minWidth: 48 },
  wpm: { minWidth: 40, textAlign: "right" },
  accuracy: { minWidth: 83 },
  // At the top of the number, as the website's.
  unit: {
    alignSelf: "baseline",
    fontFamily: fonts.pixel,
    fontSize: 13,
    letterSpacing: 1,
    color: colors.muted,
  },
  best: {
    fontFamily: fonts.pixel,
    fontSize: 11,
    letterSpacing: 1,
    color: colors.muted,
  },
});
