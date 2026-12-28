import type { Progress } from "@fluency-arcade/core/features/progress-page/progressJson";
import type { ProgressWindow } from "@fluency-arcade/core/features/progress-page/progressSeries";

import { CoverageCard } from "./CoverageCard.tsx";
import { LanesCard } from "./LanesCard.tsx";
import type { ProgressSite } from "./progressSite.ts";

import p from "./progress.module.css";

/**
 * The lanes beside PACK COVERAGE (under it below tablet landscape), under
 * the findings (`Findings`), which wait for no window; BREAKDOWN under them
 * is `BreakdownTable`. While `progress` loads (null) the numbers and lanes
 * are flat blocks.
 */
export function ProgressLanes({
  site,
  window,
  progress,
  locked,
}: {
  site: ProgressSite;
  window: ProgressWindow;
  /** Null while loading. */
  progress: Progress | null;
  locked: boolean;
}) {
  return (
    <div className={p.row}>
      <LanesCard
        site={site}
        window={window}
        series={progress?.series ?? null}
        locked={locked}
      />
      <CoverageCard site={site} coverage={progress?.coverage ?? null} />
    </div>
  );
}
