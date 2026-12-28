import {
  dayOf,
  isCount,
  isRecord,
  listFromJson,
} from "../../lib/jsonGuards.ts";
import type { TierCoverage } from "./packCoverage.ts";
import type { ProgressSeries } from "./progressSeries.ts";

/** What the Progress page shows for one pack and window: the web's `readProgress`, which the app reads from the progress route. */
export type Progress = {
  series: ProgressSeries;
  coverage: TierCoverage[];
  /** For a free account while premium is on sale (#1435): SPEED, TOO SLOW, the longer windows and BREAKDOWN are premium, and their figures are left out. */
  locked?: true;
};

type Figures = ProgressSeries["window"];

export const isShare = (v: unknown): v is number | null =>
  v === null || isCount(v);

function figuresFromJson(v: unknown): Figures | null {
  return isRecord(v) &&
    isShare(v.right) &&
    isShare(v.speedMs) &&
    isShare(v.tooSlow)
    ? { right: v.right, speedMs: v.speedMs, tooSlow: v.tooSlow }
    : null;
}

function pointFromJson(v: unknown): ProgressSeries["points"][number] | null {
  const figures = figuresFromJson(v);
  const end = isRecord(v) ? dayOf(v.end) : null;

  return figures && end && isRecord(v) && isCount(v.solid)
    ? { end, solid: v.solid, ...figures }
    : null;
}

/** A `ProgressSeries` from JSON, its days back as dates; null when it doesn't read. */
export function seriesFromJson(v: unknown): ProgressSeries | null {
  if (!isRecord(v)) {
    return null;
  }

  const since = dayOf(v.since);
  const points = listFromJson(v.points, pointFromJson);
  const window = figuresFromJson(v.window);
  const before = figuresFromJson(v.before);

  if (
    (v.since !== null && !since) ||
    typeof v.firstWeek !== "boolean" ||
    !points ||
    !isCount(v.solid) ||
    !isShare(v.solidChange) ||
    !window ||
    (v.before !== null && !before)
  ) {
    return null;
  }

  return {
    since,
    firstWeek: v.firstWeek,
    points,
    solid: v.solid,
    solidChange: v.solidChange,
    window,
    before,
  };
}

const tierFromJson = (v: unknown): TierCoverage | null =>
  isRecord(v) &&
  isCount(v.tier) &&
  isCount(v.size) &&
  isCount(v.seen) &&
  isCount(v.solid)
    ? { tier: v.tier, size: v.size, seen: v.seen, solid: v.solid }
    : null;

/** The progress route's answer, its days back as dates; null when it doesn't read. */
export function progressFromJson(v: unknown): Progress | null {
  const series = isRecord(v) ? seriesFromJson(v.series) : null;
  const coverage = isRecord(v) ? listFromJson(v.coverage, tierFromJson) : null;

  return (
    series &&
    coverage && {
      series,
      coverage,
      ...(isRecord(v) && v.locked === true && { locked: true }),
    }
  );
}
