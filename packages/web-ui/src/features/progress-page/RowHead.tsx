import type { BreakdownRow } from "@fluency-arcade/core/features/progress-page/breakdown";
import { points } from "@fluency-arcade/core/features/progress-page/chartPlots";
import { sparkHeights } from "@fluency-arcade/core/features/progress-page/chartScale";
import { percentText } from "@fluency-arcade/core/features/progress-page/figureText";
import type { ReactNode } from "react";

import type { ProgressSite } from "./progressSite.ts";
import { Ring } from "./Ring.tsx";
import { RowLines } from "./RowLines.tsx";

import b from "./breakdown.module.css";
import p from "./progress.module.css";

/** The card's ▼ (▲ once open, by its CSS), as round 73's boards draw it. */
const toggle = (
  <span className={b.toggle} aria-hidden="true">
    <svg viewBox="0 0 7 4" shapeRendering="crispEdges">
      <path
        fill="currentColor"
        d="M0 0h7v1h-1v1h-1v1h-1v1h-1v-1h-1v-1h-1v-1h-1z"
      />
    </svg>
  </span>
);

/** The row's small chart: SOLID items at each point of the window (a grammar row's share right, being one item: a point without answers an empty slot, a 0% one a 1px bar); a dashed line in its first week or never played. */
function Spark({ row }: { row: BreakdownRow | null }) {
  if (!row) {
    return <span className={`${b.sparkBlock} ${p.block}`} />;
  }

  if (!row.series || row.series.firstWeek) {
    return <span className={b.sparkNone} />;
  }

  const heights = sparkHeights(row.by, row.series.points);
  const last = heights.length - 1;

  return (
    <span className={b.spark} aria-hidden="true">
      {heights.map((h, i) =>
        // Fixed while shown: one bar per point, oldest first.
        h === null ? (
          <span key={i} className={b.sparkGap} />
        ) : (
          <span
            key={i}
            className={i === last ? b.sparkNow : b.sparkBar}
            style={{ height: `max(1px, ${String(100 * h)}%)` }}
          />
        ),
      )}
    </span>
  );
}

/**
 * One row's card (round 73, option B): its name and its ▼, a RIGHT
 * ring with the share in it beside RIGHT's change this week, SOLID now
 * (a topic row's out of its words, a grammar row's label) with its change
 * this week and SPEED with five too-slow pips and the share, then the
 * small chart. While
 * loading (`row` null) the figures are flat blocks and the ring a track; a
 * row never played has an empty dashed ring and NOT PLAYED YET.
 */
export function RowHead({
  site,
  name,
  spoken,
  point,
  row,
}: {
  site: ProgressSite;
  /** A grammar row's: its label line under RIGHT and SPEED, across the card. */
  point: boolean;
  name: ReactNode;
  /** The row's name in words, for aria labels. */
  spoken: string;
  /** Null while loading. */
  row: BreakdownRow | null;
}) {
  const { t } = site;
  const series = row?.series ?? null;
  const right = points(series?.window.right ?? null);
  const unplayed = row !== null && series === null;

  return (
    <>
      <span className={b.nameLine}>
        <span className={b.name}>{name}</span>
        {!unplayed && toggle}
      </span>
      <span className={point ? `${b.body} ${b.pointBody}` : b.body}>
        <Ring
          size={72}
          thick={0.14}
          shares={[series?.window.right ?? null]}
          label={
            series &&
            (right === null
              ? t("progressPage.rings.none")
              : t("progressPage.breakdown.rightAria", { n: right }))
          }
          className={b.ring}
        >
          {(series || unplayed) && (
            <span className={b.ringFigure}>
              {percentText(t, series?.window.right ?? null)}
            </span>
          )}
        </Ring>
        {unplayed ? (
          <span className={b.notPlayed}>
            {t("progressPage.breakdown.notPlayed")}
          </span>
        ) : (
          <RowLines site={site} spoken={spoken} row={row} />
        )}
      </span>
      <Spark row={row} />
    </>
  );
}
