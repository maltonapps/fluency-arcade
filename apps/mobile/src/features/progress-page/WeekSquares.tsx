import type { ProgressSeries } from "@fluency-arcade/core/features/progress-page/progressSeries";
import { firstWeekDay } from "@fluency-arcade/core/features/progress-page/ring";
import { StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { colors, fonts } from "@/theme/theme";

/**
 * The first week's seven squares (the web's `WeekSquares`), filled up to
 * the day it is now (counting from the first round), with DAY n OF 7: in a
 * chart's place until it starts. An opened row's are smaller (`small`).
 */
export function WeekSquares({
  series,
  small = false,
  height,
}: {
  series: ProgressSeries;
  small?: boolean;
  /** The room it fills, the chart's it stands for. */
  height: number;
}) {
  const t = useTranslations();
  const day = firstWeekDay(
    series.since,
    series.points.at(-1)?.end ?? series.since ?? new Date(0),
  );
  const size = small ? 14 : 18;

  return (
    <View style={[styles.week, { height }]}>
      <View aria-hidden style={[styles.squares, { gap: small ? 4 : 6 }]}>
        {[1, 2, 3, 4, 5, 6, 7].map((d) => (
          <View
            key={d}
            style={[
              styles.square,
              { width: size, height: size },
              d <= day && styles.squareOn,
            ]}
          />
        ))}
      </View>
      <Text style={styles.day}>{t("progressPage.day", { n: day })}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  week: { alignItems: "center", justifyContent: "center", gap: 8 },
  squares: { flexDirection: "row" },
  square: {
    backgroundColor: colors.white,
    borderWidth: 3,
    borderColor: colors.ink,
  },
  squareOn: { backgroundColor: colors.player },
  day: {
    fontFamily: fonts.pixelBold,
    fontSize: 12,
    lineHeight: 14,
    letterSpacing: 2,
    color: colors.muted,
  },
});
