import {
  type BuiltPlot,
  rightPlot,
  slowPlot,
  solidPlot,
  speedPlot,
  trendPlot,
} from "@fluency-arcade/core/features/progress-page/chartPlots";
import { pointText } from "@fluency-arcade/core/features/progress-page/figureText";
import type {
  ProgressSeries,
  ProgressWindow,
} from "@fluency-arcade/core/features/progress-page/progressSeries";
import { StyleSheet, Text, View } from "react-native";
import { useLocale, useTranslations } from "use-intl";

import { PixelArt } from "@/components/ui/PixelArt";
import { colors, fonts } from "@/theme/theme";

import { type BarKind, Bars } from "./Bars";
import { DATES_H, progressStyles as p } from "./progressStyles";
import { WeekSquares } from "./WeekSquares";

/** An opened row's charts, in order, each with the plot it draws. */
const CHARTS = [
  { kind: "solid", build: solidPlot },
  { kind: "right", build: rightPlot },
  { kind: "speed", build: speedPlot },
  { kind: "slow", build: slowPlot },
] as const;

/** The pixel → between a chart's first and last values, drawn so it never falls back to another font's arrow (#1091). */
const ARROW = [
  "0000001000",
  "0000000100",
  "0000000010",
  "1111111111",
  "0000000010",
  "0000000100",
  "0000001000",
] as const;

/** A chart's rows (`breakdown.module.css`): its head (two lines), the bars' room with the newest value's line over them, the dates. */
const HEAD_H = 30;
const PLOT_H = 67;
const BARS_H = 53;
const GAP = 6;

/** One chart: its name and first → last value, the bars with the newest one's value over them and the first and last dates; the first week's squares in their place. */
function MiniChart({
  name,
  kind,
  plot,
  newest,
  series,
}: {
  name: string;
  kind: BarKind;
  plot: BuiltPlot | "firstWeek";
  newest: string | null;
  series: ProgressSeries;
}) {
  return (
    <View style={styles.mini}>
      <View style={styles.head}>
        <Text numberOfLines={1} style={styles.name}>
          {name}
        </Text>
        {plot !== "firstWeek" && (
          // The plot's own name reads first and last out.
          <View aria-hidden style={styles.ends}>
            <Text numberOfLines={1} style={styles.endText}>
              {plot.from}
            </Text>
            <PixelArt rows={ARROW} px={1} color={colors.muted} />
            <Text numberOfLines={1} style={styles.endText}>
              {plot.to}
            </Text>
          </View>
        )}
      </View>
      {plot === "firstWeek" ? (
        <WeekSquares series={series} small height={PLOT_H + GAP + DATES_H} />
      ) : (
        <>
          <View style={styles.plot}>
            <Bars
              heights={plot.heights}
              kind={kind}
              newest={newest}
              aria={plot.aria}
              height={BARS_H}
            />
          </View>
          <View aria-hidden style={p.dates}>
            <Text style={p.dateText}>{plot.xStart}</Text>
            <Text style={p.dateText}>{plot.xEnd}</Text>
          </View>
        </>
      )}
    </View>
  );
}

/**
 * An opened row's four charts (round 73, option B; the web's `RowCharts`
 * at its phone steps): SOLID, RIGHT, SPEED and TOO SLOW over the page's
 * window for the row alone, two by two where two fit and one under
 * another where they don't (a 320dp phone); a grammar row's leave SOLID
 * out (`solid` false), one item being only ever 0 or 1 SOLID, the last
 * of the three across. `where` names the row in their accessibility
 * labels ("in Word Strike").
 */
export function RowCharts({
  window,
  series,
  where,
  solid,
}: {
  window: ProgressWindow;
  series: ProgressSeries;
  where: string;
  solid: boolean;
}) {
  const t = useTranslations();
  const lang = useLocale();
  const named = t("progressPage.breakdown.per", {
    where,
    per: t(`progressPage.per.${window}`),
  });
  const names = {
    solid: t("progressPage.names.solid"),
    right: t("progressPage.names.right"),
    speed: t("progressPage.speed.name"),
    slow: t("progressPage.names.tooSlow"),
  };
  const last = series.points.at(-1);
  const newest = last ? pointText(t, last) : null;
  // A point without play has no bar to label.
  const shown = {
    solid: true,
    right: last?.right != null,
    speed: last?.speedMs != null,
    slow: last?.tooSlow != null,
  };

  return (
    <View style={styles.charts}>
      {CHARTS.filter(({ kind }) => solid || kind !== "solid").map(
        ({ kind, build }) => (
          <MiniChart
            key={kind}
            name={names[kind]}
            kind={kind}
            plot={trendPlot(window, series, named, build, t, lang)}
            newest={newest && shown[kind] ? newest[kind] : null}
            series={series}
          />
        ),
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  charts: { flexDirection: "row", flexWrap: "wrap", gap: 14 },
  // Two to a line where each has 110 points; a lone last one takes the line.
  mini: { flexBasis: "40%", flexGrow: 1, minWidth: 110, gap: GAP },
  head: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignContent: "flex-start",
    justifyContent: "space-between",
    columnGap: 6,
    rowGap: 2,
    height: HEAD_H,
  },
  name: {
    fontFamily: fonts.pixelBold,
    fontSize: 12,
    lineHeight: 14,
    letterSpacing: 1,
    color: colors.ink,
  },
  ends: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginLeft: "auto",
  },
  endText: {
    fontFamily: fonts.pixel,
    fontSize: 12,
    lineHeight: 14,
    letterSpacing: 1,
    color: colors.muted,
  },
  plot: { height: PLOT_H, justifyContent: "flex-end" },
});
