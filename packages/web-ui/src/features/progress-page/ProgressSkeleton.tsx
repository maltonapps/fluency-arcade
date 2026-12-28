import type { ProgressWindow } from "@fluency-arcade/core/features/progress-page/progressSeries";
import type { ComponentProps } from "react";

import { BreakdownCards } from "./BreakdownCards.tsx";
import { BreakdownTable } from "./BreakdownTable.tsx";
import { ProgressFigures } from "./ProgressFigures.tsx";
import { ProgressLanes } from "./ProgressLanes.tsx";
import type { ProgressSite } from "./progressSite.ts";

import u from "../../components/ui/ui.module.css";
import p from "./progress.module.css";

/** BREAKDOWN's cards while they load, under its live switch: every name in place, the figures flat blocks. */
export function CardsSkeleton(
  props: Omit<ComponentProps<typeof BreakdownCards>, "rows">,
) {
  const { t } = props.site;

  return (
    <>
      <p className={u.srOnly} role="status">
        {t("progressPage.loading")}
      </p>
      <div className={p.skeleton} inert>
        <BreakdownCards {...props} rows={null} />
      </div>
    </>
  );
}

/** The whole of BREAKDOWN, its switch too, while the findings over it load, under `FiguresSkeleton`'s status line. */
export function BreakdownSkeleton(
  props: Omit<ComponentProps<typeof BreakdownCards>, "rows">,
) {
  const { site, window, by, offered } = props;

  return (
    <div className={p.skeleton} inert>
      <BreakdownTable site={site} window={window} by={by} offered={offered}>
        <BreakdownCards {...props} rows={null} />
      </BreakdownTable>
    </div>
  );
}

/**
 * The Progress page's head and rings while they load (round 73, option B,
 * loading board): the page itself with no figures, so every name is in
 * place, the rings are tracks and the numbers flat blocks. It has the
 * page's status line.
 */
export function FiguresSkeleton(
  props: Omit<ComponentProps<typeof ProgressFigures>, "progress">,
) {
  const { t } = props.site;

  return (
    <>
      <p className={u.srOnly} role="status">
        {t("progressPage.loading")}
      </p>
      <div className={p.skeleton} inert>
        <ProgressFigures {...props} progress={null} />
      </div>
    </>
  );
}

/** The lanes and PACK COVERAGE while they load, under `FiguresSkeleton`'s status line. */
export function LanesSkeleton({
  site,
  window,
  locked,
}: {
  site: ProgressSite;
  window: ProgressWindow;
  locked: boolean;
}) {
  return (
    <div className={p.skeleton} inert>
      <ProgressLanes
        site={site}
        window={window}
        progress={null}
        locked={locked}
      />
    </div>
  );
}
