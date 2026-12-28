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

import { Bars } from "./Bars.tsx";
import type { ProgressSite } from "./progressSite.ts";
import { WeekSquares } from "./WeekSquares.tsx";

import b from "./breakdown.module.css";
import c from "./charts.module.css";

/** An opened row's charts, in order, each with the plot it draws. */
const CHARTS = [
  { kind: "solid", build: solidPlot },
  { kind: "right", build: rightPlot },
  { kind: "speed", build: speedPlot },
  { kind: "slow", build: slowPlot },
] as const;

/** The pixel → between a chart's first and last values, drawn so it never falls back to another font's arrow (#1091). */
const arrow = (
  <svg viewBox="0 0 10 7" shapeRendering="crispEdges" className={b.arrow}>
    <path
      fill="currentColor"
      d="M0 3h10v1h-10zM6 0h1v1h-1zM7 1h1v1h-1zM8 2h1v1h-1zM8 4h1v1h-1zM7 5h1v1h-1zM6 6h1v1h-1z"
    />
  </svg>
);

/** One chart: its name and first → last value, the bars with the newest one's value on it and the first and last dates; the first week's squares in their place. */
function MiniChart({
  site,
  name,
  kind,
  plot,
  newest,
  series,
}: {
  site: ProgressSite;
  name: string;
  kind: (typeof CHARTS)[number]["kind"];
  plot: BuiltPlot | "firstWeek";
  newest: string | null;
  series: ProgressSeries;
}) {
  return (
    <figure className={b.mini}>
      <span className={b.miniHead}>
        <span className={b.miniName}>{name}</span>
        {plot !== "firstWeek" && (
          // The plot's own name reads first and last out.
          <span className={b.ends} aria-hidden="true">
            {plot.from}
            {arrow}
            {plot.to}
          </span>
        )}
      </span>
      {plot === "firstWeek" ? (
        <WeekSquares site={site} series={series} className={b.miniWeek} />
      ) : (
        <>
          <Bars
            heights={plot.heights}
            kind={kind}
            newest={newest}
            aria={plot.aria}
            className={b.miniBars}
          />
          <span className={c.dates} aria-hidden="true">
            <span>{plot.xStart}</span>
            <span>{plot.xEnd}</span>
          </span>
        </>
      )}
    </figure>
  );
}

/**
 * An opened row's four charts (round 73, option B): SOLID, RIGHT, SPEED
 * and TOO SLOW over the page's window for the row alone; a grammar row's
 * leave SOLID out (`solid` false), one item being only ever 0 or 1 SOLID.
 * `where` names the row in their aria labels ("in Word Strike").
 */
export function RowCharts({
  site,
  window,
  series,
  where,
  solid,
}: {
  site: ProgressSite;
  window: ProgressWindow;
  series: ProgressSeries;
  where: string;
  solid: boolean;
}) {
  const { t } = site;
  const { lang } = site;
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
    <div className={solid ? b.charts : `${b.charts} ${b.chartsThree}`}>
      {CHARTS.filter(({ kind }) => solid || kind !== "solid").map(
        ({ kind, build }) => (
          <MiniChart
            site={site}
            key={kind}
            name={names[kind]}
            kind={kind}
            plot={trendPlot(window, series, named, build, t, lang)}
            newest={newest && shown[kind] ? newest[kind] : null}
            series={series}
          />
        ),
      )}
    </div>
  );
}
