import type { BreakdownRow } from "@fluency-arcade/core/features/progress-page/breakdown";
import { points } from "@fluency-arcade/core/features/progress-page/chartPlots";
import {
  percentText,
  secondsText,
} from "@fluency-arcade/core/features/progress-page/figureText";
import { rightChange } from "@fluency-arcade/core/features/progress-page/progressSeries";
import { slowPips } from "@fluency-arcade/core/features/progress-page/ring";
import { solidOutOf } from "@fluency-arcade/core/features/progress-page/solidOutOf";
import type { Label } from "@fluency-arcade/core/features/wordbook/itemLabel";
import type { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { LabelMeter } from "@/features/wordbook/LabelMeter";
import { useScreenSize } from "@/lib/useScreenSize";
import { colors, fonts } from "@/theme/theme";

import { Chip } from "./Chip";
import { progressStyles as p } from "./progressStyles";

/** A figure line's height and the gap between lines, which the card's body is built from. */
export const LINE_H = 22;
export const LINE_GAP = 6;

/** Under this window width a grammar row's SOLID line drops its name (the web's 320px page). */
const NARROW = 360;

/** A change this week, read out in words; the dash in the row's first week. */
function WeekChip({ n, first }: { n: number | null; first: boolean }) {
  const t = useTranslations();

  if (first) {
    return <Chip n={null} unit={String} aria={null} />;
  }

  return (
    <Chip
      n={n}
      unit={(abs) => t("progressPage.count", { n: abs })}
      aria={
        n === null
          ? null
          : t("progressPage.breakdown.changeAria", {
              change: t("progressPage.breakdown.change", { n }),
            })
      }
    />
  );
}

/** A label and its figures on one line; a flat block for the figures while loading. */
function Line({
  label,
  children,
}: {
  /** None: the figures alone, at the line's end. */
  label: string | null;
  children?: ReactNode;
}) {
  return (
    <View style={[styles.line, label === null && styles.lineEnd]}>
      {label !== null && <Text style={styles.label}>{label}</Text>}
      <View style={styles.figures}>
        {children ?? <View style={[p.block, styles.lineBlock]} />}
      </View>
    </View>
  );
}

/** A grammar row's SOLID: its label after the label's meter, then the one it had a week ago when different (`WAS NEW`), else the dash. */
function PointLabel({
  spoken,
  label,
}: {
  spoken: string;
  label: NonNullable<BreakdownRow["label"]>;
}) {
  const t = useTranslations();
  const name = (l: Label) => t(`wordbook.labels.${l}`);

  return (
    <View
      accessible
      accessibilityLabel={t("progressPage.breakdown.grammarLabelAria", {
        name: spoken,
        label: name(label.now).toLowerCase(),
        was: label.was ? name(label.was).toLowerCase() : "none",
      })}
      style={styles.figures}
    >
      <View style={styles.labelValue}>
        <LabelMeter label={label.now} size={8} />
        <Text numberOfLines={1} style={styles.value}>
          {name(label.now)}
        </Text>
      </View>
      <View style={[p.chip, p.flat]}>
        <Text numberOfLines={1} style={[p.chipText, p.flatText]}>
          {label.was
            ? t("progressPage.breakdown.wasLabel", { label: name(label.was) })
            : t("progressPage.noChange")}
        </Text>
      </View>
    </View>
  );
}

/**
 * A row's figure lines (the web's `RowLines`): RIGHT's change this week,
 * SOLID now with its change (a grammar row's label, `PointLabel`) and
 * SPEED with its too-slow pips and share; flat blocks while loading (`row`
 * null). Each is a part the card lays out: RIGHT and SOLID beside the
 * ring, SPEED across under it (a grammar row's SOLID under SPEED).
 */
export function useRowLines(spoken: string, row: BreakdownRow | null) {
  const t = useTranslations();
  const narrow = useScreenSize().width < NARROW;
  const series = row?.series ?? null;
  const first = series?.firstWeek ?? false;
  const week = row?.week ?? null;
  const slow = points(series?.window.tooSlow ?? null);
  const topic =
    row?.series && solidOutOf({ ...row, series: row.series }, spoken, t);
  const label = row?.label ?? null;
  const solidName = t("progressPage.names.solid");

  return {
    right: (
      <Line label={t("progressPage.names.right")}>
        {series && <WeekChip n={rightChange(week)} first={first} />}
      </Line>
    ),
    solid: label ? (
      <Line label={narrow ? null : solidName}>
        {series && <PointLabel spoken={spoken} label={label} />}
      </Line>
    ) : (
      <Line label={solidName}>
        {series && (
          <>
            <Text
              accessibilityLabel={topic?.aria}
              numberOfLines={1}
              style={styles.value}
            >
              {topic?.value ?? t("progressPage.count", { n: series.solid })}
            </Text>
            <WeekChip n={week?.solidChange ?? null} first={first} />
          </>
        )}
      </Line>
    ),
    speed: (
      <Line label={t("progressPage.speed.name")}>
        {series && (
          <>
            <Text numberOfLines={1} style={styles.value}>
              {secondsText(t, series.window.speedMs)}
            </Text>
            <View aria-hidden style={styles.pips}>
              {[1, 2, 3, 4, 5].map((k) => (
                <View
                  key={k}
                  style={[styles.pip, k <= slowPips(slow ?? 0) && styles.pipOn]}
                />
              ))}
            </View>
            <Text numberOfLines={1} style={styles.slow}>
              {percentText(t, series.window.tooSlow)}
            </Text>
          </>
        )}
      </Line>
    ),
  };
}

const styles = StyleSheet.create({
  // Wraps where a long name leaves the figures no room (Polish on a 320dp phone).
  line: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    columnGap: 6,
    minHeight: LINE_H,
  },
  lineEnd: { justifyContent: "flex-end" },
  label: {
    fontFamily: fonts.pixel,
    fontSize: 12,
    letterSpacing: 0.5,
    color: colors.muted,
  },
  figures: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginLeft: "auto",
  },
  lineBlock: { width: 50, height: 18 },
  value: { fontFamily: fonts.pixelBold, fontSize: 14, color: colors.ink },
  labelValue: { flexDirection: "row", alignItems: "center", gap: 6 },
  pips: { flexDirection: "row", gap: 2 },
  pip: {
    width: 6,
    height: 12,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.wrongInk,
  },
  pipOn: { backgroundColor: colors.wrongInk },
  slow: { fontFamily: fonts.pixel, fontSize: 12, color: colors.muted },
});
