import {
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
import { getLocale } from "next-intl/server";
import { getTranslations } from "next-intl/server";

import { LockIcon } from "../../components/icons/LockIcon";
import { LockedLink } from "../premium/LockedLink";
import { Bars } from "./Bars";
import { progressHref } from "./progressUrl";
import { WeekSquares } from "./WeekSquares";

import l from "../premium/locked.module.css";
import c from "./charts.module.css";
import p from "./progress.module.css";

/** The lanes, top to bottom, each with the plot it draws and whether it is premium. */
const LANES = [
  { kind: "solid", build: solidPlot, premium: false },
  { kind: "right", build: rightPlot, premium: false },
  { kind: "speed", build: speedPlot, premium: true },
  { kind: "slow", build: slowPlot, premium: true },
] as const;

/**
 * EACH DAY, WEEK or MONTH (round 73, option B): SOLID, RIGHT, SPEED and
 * SLOW as lanes of bars over one time axis, each named on the left with
 * its newest point's value on the right, the first and last dates under
 * them. In the first week the seven squares fill the lanes' rows; while
 * loading (`series` null) each lane is a flat block. A locked lane keeps its
 * room, with no bars and a lock for its value.
 */
export async function LanesCard({
  window,
  series,
  locked,
}: {
  window: ProgressWindow;
  series: ProgressSeries | null;
  locked: boolean;
}) {
  const t = await getTranslations();
  const lang = await getLocale();
  const per = t(`progressPage.per.${window}`);
  const names = {
    solid: t("progressPage.names.solid"),
    right: t("progressPage.names.right"),
    speed: t("progressPage.speed.name"),
    slow: t("progressPage.names.slow"),
  };
  const newest = series?.points.at(-1);
  const values = newest ? pointText(t, newest) : null;
  const plots = series
    ? LANES.map(({ build }) => trendPlot(window, series, per, build, t, lang))
    : null;
  const dates = plots?.[0];

  return (
    <section aria-label={t(`progressPage.each.${window}`)} className={p.card}>
      <h2 className={p.name}>{t(`progressPage.each.${window}`)}</h2>
      <div className={p.lanes}>
        {series?.firstWeek ? (
          <WeekSquares series={series} className={p.laneWeek} />
        ) : (
          LANES.map(({ kind, premium }, i) => {
            const plot = plots?.[i];
            const lane = kind === "slow" ? p.laneSlow : p.lane;

            return locked && premium ? (
              <LockedLink
                key={kind}
                name={names[kind]}
                from={progressHref("4w")}
                className={lane}
              >
                <span className={p.laneName}>{names[kind]}</span>
                <span className={`${c.bars} ${p.laneBars}`} />
                <span className={p.laneValue}>
                  <LockIcon className={l.lock} />
                </span>
              </LockedLink>
            ) : (
              <div key={kind} className={lane}>
                <span className={p.laneName}>{names[kind]}</span>
                {plot === undefined || plot === "firstWeek" ? (
                  <span className={`${p.block} ${p.laneBars}`} />
                ) : (
                  <Bars
                    heights={plot.heights}
                    kind={kind}
                    aria={plot.aria}
                    className={p.laneBars}
                  />
                )}
                <span className={p.laneValue}>{values?.[kind]}</span>
              </div>
            );
          })
        )}
        <span className={`${c.dates} ${p.laneDates}`} aria-hidden="true">
          <span>{dates && dates !== "firstWeek" && dates.xStart}</span>
          <span>{dates && dates !== "firstWeek" && dates.xEnd}</span>
        </span>
      </div>
    </section>
  );
}
