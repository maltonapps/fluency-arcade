import type { Progress } from "@fluency-arcade/core/features/progress-page/progressJson";
import type { ProgressWindow } from "@fluency-arcade/core/features/progress-page/progressSeries";

import { CoverageCard } from "./CoverageCard";
import { LanesCard } from "./LanesCard";

import p from "./progress.module.css";

/**
 * The lanes beside PACK COVERAGE (under it below tablet landscape), under
 * the findings (`Findings`), which wait for no window; BREAKDOWN under them
 * is `BreakdownTable`. While `progress` loads (null) the numbers and lanes
 * are flat blocks.
 */
export function ProgressLanes({
  window,
  progress,
}: {
  window: ProgressWindow;
  /** Null while loading. */
  progress: Progress | null;
}) {
  return (
    <div className={p.row}>
      <LanesCard window={window} series={progress?.series ?? null} />
      <CoverageCard coverage={progress?.coverage ?? null} />
    </div>
  );
}
