import {
  countHeights,
  shareHeights,
} from "@fluency-arcade/core/features/wordbook/barHeights";
import type { ProgressWeek } from "@fluency-arcade/core/features/wordbook/progressWeeks";
import { StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { colors, fonts } from "@/theme/theme";

import { boardStyles } from "./boardStyles";

/** One chart: its caption (name, this week's value, the change since last week) over its bars, oldest week first. */
function Chart({
  name,
  value,
  change,
  heights,
  label,
  still,
}: {
  name: string;
  value: string;
  change: number | null;
  /** Each bar 0 to 1 of the chart's height. */
  heights: readonly number[];
  label: string;
  still: boolean;
}) {
  const t = useTranslations();

  return (
    <View style={[styles.chart, still && styles.block]}>
      <View style={[styles.lines, still && styles.unseen]}>
        <View style={styles.caption}>
          <Text style={boardStyles.caption}>{name}</Text>
          <Text style={styles.value}>{value}</Text>
          {change !== null && (
            <Text style={[styles.change, change < 0 && styles.changeDown]}>
              {t("wordbook.progress.change", { n: change })}
            </Text>
          )}
        </View>
        <View accessible accessibilityLabel={label} style={styles.bars}>
          {heights.map((h, i) => (
            <View
              // Fixed while shown: one bar per week, oldest first.
              key={i}
              style={[
                styles.bar,
                i === heights.length - 1 && styles.barNow,
                { height: `${String(100 * h)}%` },
              ]}
            />
          ))}
        </View>
        <View style={styles.axis} aria-hidden>
          <Text style={styles.axisText}>
            {t("wordbook.progress.weeksAgo", { n: heights.length - 1 })}
          </Text>
          <Text style={[styles.axisText, styles.axisNow]}>
            {t("wordbook.progress.thisWeek")}
          </Text>
        </View>
      </View>
    </View>
  );
}

/**
 * PROGRESS's two weekly charts (two weeks or more), side by side, or one
 * under the other on a phone too narrow for the labels under them: SOLID
 * ITEMS at each week's end and the share of RIGHT ANSWERS in it, as the
 * web's. A week with no answers has no right share: its bar is empty and it
 * has no change. `still` is the Wordbook's skeleton's: a flat block over each
 * chart's own lines, unseen, so it is as tall as the chart it stands for.
 */
export function ProgressCharts({
  weeks,
  still = false,
}: {
  weeks: ProgressWeek[];
  still?: boolean;
}) {
  const t = useTranslations();
  const solid = weeks.map((w) => w.solid);
  const points = weeks.map((w) =>
    w.right === null ? null : Math.round(w.right * 100),
  );
  const last = weeks.length - 1;
  const pct = (p: number | null | undefined, none: string) =>
    p == null ? none : t("wordbook.progress.percent", { n: p });
  const pointsThen = points.at(last - 1);
  const pointsNow = points.at(last);

  return (
    <View style={styles.charts}>
      <Chart
        still={still}
        name={t("wordbook.progress.solid")}
        value={String(solid[last])}
        change={solid[last] - solid[last - 1]}
        heights={countHeights(solid)}
        label={t("wordbook.progress.solidAria", {
          first: solid[0],
          last: solid[last],
          weeks: weeks.length - 1,
        })}
      />
      <Chart
        still={still}
        name={t("wordbook.progress.right")}
        value={pct(pointsNow, t("wordbook.progress.none"))}
        change={
          pointsNow == null || pointsThen == null
            ? null
            : pointsNow - pointsThen
        }
        heights={shareHeights(points)}
        label={t("wordbook.progress.rightAria", {
          first: pct(points[0], t("wordbook.progress.noAnswers")),
          last: pct(pointsNow, t("wordbook.progress.noAnswers")),
          weeks: weeks.length - 1,
        })}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  // From the bottom, so the bars are level where one caption takes more lines.
  charts: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "flex-end",
    gap: 14,
  },
  // Side by side where the longest axis labels (French) fit under each on two lines.
  chart: { flexBasis: "40%", flexGrow: 1, minWidth: 136 },
  lines: { gap: 6 },
  block: { backgroundColor: colors.track },
  unseen: { opacity: 0 },
  caption: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "baseline",
    columnGap: 10,
    rowGap: 4,
  },
  value: { fontFamily: fonts.pixelBold, fontSize: 20, color: colors.ink },
  change: {
    fontFamily: fonts.pixelBold,
    fontSize: 13,
    letterSpacing: 1,
    color: colors.goodInk,
  },
  changeDown: { color: colors.wrongInk },
  bars: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 4,
    height: 40,
    borderBottomWidth: 3,
    borderColor: colors.ink,
  },
  bar: { flex: 1, backgroundColor: colors.line },
  barNow: { backgroundColor: colors.player },
  axis: {
    flexDirection: "row",
    justifyContent: "space-between",
    columnGap: 8,
  },
  axisText: {
    flexShrink: 1,
    fontFamily: fonts.pixel,
    fontSize: 12,
    letterSpacing: 1,
    color: colors.muted,
  },
  axisNow: { textAlign: "right" },
});
