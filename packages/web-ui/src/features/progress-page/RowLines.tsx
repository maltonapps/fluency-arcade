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

import { LabelMeter } from "../wordbook/LabelMeter.tsx";
import { Chip } from "./Chip.tsx";
import type { ProgressSite } from "./progressSite.ts";

import b from "./breakdown.module.css";
import c from "./charts.module.css";
import p from "./progress.module.css";

/** A change this week, read out in words; the dash in the row's first week. */
function WeekChip({
  site,
  n,
  first,
}: {
  site: ProgressSite;
  n: number | null;
  first: boolean;
}) {
  const { t } = site;

  if (first) {
    return <Chip site={site} n={null} unit={String} aria={null} />;
  }

  return (
    <Chip
      site={site}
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
function Line({ label, children }: { label: string; children?: ReactNode }) {
  return (
    <span className={b.line}>
      <span className={b.label}>{label}</span>
      <span className={b.figures}>
        {children ?? <span className={`${p.block} ${b.lineBlock}`} />}
      </span>
    </span>
  );
}

/** A grammar row's SOLID: its label with the label's meter, then the one it had a week ago when different (`WAS NEW`), else the dash. */
function PointLabel({
  site,
  spoken,
  label,
}: {
  site: ProgressSite;
  spoken: string;
  label: NonNullable<BreakdownRow["label"]>;
}) {
  const { t } = site;
  const name = (l: Label) => t(`wordbook.labels.${l}`);

  return (
    <>
      <span
        className={b.value}
        aria-label={t("progressPage.breakdown.grammarLabelAria", {
          name: spoken,
          label: name(label.now).toLowerCase(),
          was: label.was ? name(label.was).toLowerCase() : "none",
        })}
      >
        <span className={b.labelValue} aria-hidden="true">
          <LabelMeter label={label.now} />
          {name(label.now)}
        </span>
      </span>
      <span className={c.chipFlat} aria-hidden="true">
        {label.was
          ? t("progressPage.breakdown.wasLabel", { label: name(label.was) })
          : t("progressPage.noChange")}
      </span>
    </>
  );
}

/** RIGHT's change this week, SOLID now with its change (a grammar row's label, `PointLabel`) and SPEED with its too-slow pips and share; flat blocks while loading (`row` null). */
export function RowLines({
  site,
  spoken,
  row,
}: {
  site: ProgressSite;
  /** The row's name in words, for SOLID's aria label. */
  spoken: string;
  row: BreakdownRow | null;
}) {
  const { t } = site;
  const series = row?.series ?? null;
  const chip = (n: number | null) => (
    <WeekChip site={site} n={n} first={series?.firstWeek ?? false} />
  );
  const week = row?.week ?? null;
  const slow = points(series?.window.tooSlow ?? null);
  const topic =
    row?.series && solidOutOf({ ...row, series: row.series }, spoken, t);
  const label = row?.label ?? null;

  return (
    <span className={b.lines}>
      <Line label={t("progressPage.names.right")}>
        {series && chip(rightChange(week))}
      </Line>
      <Line label={t("progressPage.names.solid")}>
        {series &&
          (label ? (
            <PointLabel site={site} spoken={spoken} label={label} />
          ) : (
            <>
              <span className={b.value} aria-label={topic?.aria}>
                {topic?.value ?? t("progressPage.count", { n: series.solid })}
              </span>
              {chip(week?.solidChange ?? null)}
            </>
          ))}
      </Line>
      <Line label={t("progressPage.speed.name")}>
        {series && (
          <>
            <span className={b.value}>
              {secondsText(t, series.window.speedMs)}
            </span>
            <span className={b.pips} aria-hidden="true">
              {[1, 2, 3, 4, 5].map((k) => (
                <span
                  key={k}
                  className={k <= slowPips(slow ?? 0) ? b.pipOn : b.pip}
                />
              ))}
            </span>
            <span className={b.slow}>
              {percentText(t, series.window.tooSlow)}
            </span>
          </>
        )}
      </Line>
    </span>
  );
}
