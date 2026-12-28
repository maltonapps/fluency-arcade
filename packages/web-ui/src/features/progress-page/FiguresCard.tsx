import {
  points,
  seconds,
} from "@fluency-arcade/core/features/progress-page/chartPlots";
import type {
  ProgressSeries,
  ProgressWindow,
} from "@fluency-arcade/core/features/progress-page/progressSeries";
import type { ReactNode } from "react";

import type { Translator } from "../../i18n/translator.ts";
import { Chip, FirstWeekTag } from "./Chip.tsx";
import { LockedMedal, MedalSkeleton } from "./EmptyMedals.tsx";
import type { ProgressSite } from "./progressSite.ts";
import { Ring } from "./Ring.tsx";

import p from "./progress.module.css";

const diff = (now: number | null, then: number | null) =>
  now === null || then === null ? null : Math.round((now - then) * 10) / 10;

/** SOLID's name, with the three squares that mark it. */
const solidName = (name: string) => (
  <>
    <span className={p.solidMark} aria-hidden="true">
      <span />
      <span />
      <span />
    </span>
    {name}
  </>
);

/** One figure as its medal shows it: the ring's share (none: SPEED's dashed circle), the figure, the change and how it reads. */
type Figure = {
  name: ReactNode;
  share: readonly (number | null)[];
  /** The figure, null with no answers. */
  value: number | null;
  text: (n: number) => string;
  ring: (n: number) => string;
  under?: string;
  change: number | null;
  lowerIsBetter?: boolean;
  changeKey?: "change" | "secondsChange" | "shareChange";
};

/** The four figures of `series` (round 73, option B); SOLID's ring is out of the pack's `total` items. */
function figures(t: Translator, s: ProgressSeries, total: number): Figure[] {
  const w = s.window;
  const pct = (n: number) => t("progressPage.percent", { n });
  const right = points(w.right);
  const speed = seconds(w.speedMs);
  const slow = points(w.tooSlow);

  return [
    {
      name: solidName(t("progressPage.names.solid")),
      share: [total > 0 ? s.solid / total : null],
      value: s.solid,
      text: (n) => t("progressPage.count", { n }),
      ring: (solid) => t("progressPage.rings.solid", { solid, total }),
      under: t("progressPage.of", { n: total }),
      change: s.solidChange,
    },
    {
      name: t("progressPage.names.right"),
      share: [w.right],
      value: right,
      text: pct,
      ring: (n) => t("progressPage.rings.right", { n }),
      change: diff(right, points(s.before?.right ?? null)),
      changeKey: "shareChange",
    },
    {
      name: t("progressPage.speed.name"),
      share: [],
      value: speed,
      text: (n) => t("progressPage.seconds", { n }),
      ring: (n) => t("progressPage.rings.speed", { n }),
      change: diff(speed, seconds(s.before?.speedMs ?? null)),
      lowerIsBetter: true,
      changeKey: "secondsChange",
    },
    {
      name: t("progressPage.names.tooSlow"),
      share: [w.tooSlow],
      value: slow,
      text: pct,
      ring: (n) => t("progressPage.rings.tooSlow", { n }),
      change: diff(slow, points(s.before?.tooSlow ?? null)),
      lowerIsBetter: true,
      changeKey: "shareChange",
    },
  ];
}

/** One figure: its ring with the figure in it, its name and its change chip (FIRST WEEK in the first week, the dash under ALL TIME). */
function Medal({
  site,
  f,
  window,
  firstWeek,
}: {
  site: ProgressSite;
  f: Figure;
  window: ProgressWindow;
  firstWeek: boolean;
}) {
  const { t } = site;
  const change = window === "all" ? null : f.change;

  return (
    <div className={p.medal}>
      <Ring
        size={112}
        thick={0.13}
        shares={f.share}
        label={
          f.value === null ? t("progressPage.rings.none") : f.ring(f.value)
        }
        className={p.figureRing}
      >
        <span className={p.figure}>
          {f.value === null ? t("progressPage.none") : f.text(f.value)}
        </span>
        {f.under && <span className={p.under}>{f.under}</span>}
      </Ring>
      <span className={p.name}>{f.name}</span>
      {firstWeek ? (
        <FirstWeekTag site={site} />
      ) : (
        <Chip
          site={site}
          n={change}
          lowerIsBetter={f.lowerIsBetter}
          unit={f.text}
          aria={
            change === null || window === "all"
              ? null
              : t(`progressPage.${f.changeKey ?? "change"}.${window}`, {
                  n: change,
                })
          }
        />
      )}
    </div>
  );
}

/**
 * The window's figures (round 73, option B): SOLID, RIGHT, SPEED and TOO
 * SLOW, each a ring with its figure in it and its change on the window
 * before under it. While loading (`series` null) the rings are tracks and
 * the figures and chips flat blocks. SPEED and TOO SLOW are premium.
 */
export function FiguresCard({
  site,
  window,
  series,
  total,
  locked,
}: {
  site: ProgressSite;
  window: ProgressWindow;
  series: ProgressSeries | null;
  /** The pack's items, all PACK COVERAGE's tiers together. */
  total: number;
  locked: boolean;
}) {
  const { t } = site;
  const speed = t("progressPage.speed.name");
  const tooSlow = t("progressPage.names.tooSlow");
  const medals = series
    ? figures(t, series, total).map((f, i) => (
        // Fixed while shown: the four figures in order.
        <Medal
          site={site}
          key={i}
          f={f}
          window={window}
          firstWeek={series.firstWeek}
        />
      ))
    : [
        solidName(t("progressPage.names.solid")),
        t("progressPage.names.right"),
        speed,
        tooSlow,
      ].map((name, i) => (
        // Fixed while shown: the four figures in order.
        <MedalSkeleton key={i} name={name} dashed={i === 2} />
      ));

  return (
    <div className={`${p.card} ${p.medals}`}>
      {locked ? medals.slice(0, 2) : medals}
      {locked && (
        <>
          <LockedMedal site={site} name={speed} />
          <LockedMedal site={site} name={tooSlow} />
        </>
      )}
    </div>
  );
}
