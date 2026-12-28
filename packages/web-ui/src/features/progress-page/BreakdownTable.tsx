import {
  breakdownsOf,
  type ShownBreakdown,
} from "@fluency-arcade/core/features/progress-page/breakdown";
import {
  offeredIds,
  type OfferedRows,
} from "@fluency-arcade/core/features/progress-page/offeredRows";
import type { ProgressWindow } from "@fluency-arcade/core/features/progress-page/progressSeries";
import type { ReactNode } from "react";

import type { ProgressSite } from "./progressSite.ts";
import { progressHref } from "./progressUrl.ts";

import b from "./breakdown.module.css";
import p from "./progress.module.css";

/** The SKILL / DIFFICULTY / PROMPT / TOPIC / GRAMMAR switch (TOPIC and GRAMMAR only where the pack offers them), each a link to its URL so Back and reload keep it. */
function BreakdownSwitch({
  site,
  window,
  by,
  offered,
}: {
  site: ProgressSite;
  window: ProgressWindow;
  by: ShownBreakdown;
  offered: OfferedRows;
}) {
  const { t } = site;

  return (
    <nav
      aria-label={t("progressPage.breakdown.switchLabel")}
      className={`${p.switch} ${b.switch}`}
    >
      {breakdownsOf(offeredIds(offered)).map((k) => (
        <site.SwitchLink
          key={k}
          href={progressHref(window, k)}
          aria-current={k === by ? "page" : undefined}
          className={k === by ? p.switchOn : p.switchLink}
        >
          {t(`progressPage.breakdown.by.${k}`)}
        </site.SwitchLink>
      ))}
    </nav>
  );
}

/**
 * BREAKDOWN, under the figures (round 73, option B): its name and switch
 * over the cards of the breakdown the URL names (`children`,
 * `BreakdownCards`). The switch stays as the cards change, so the pressed
 * option keeps focus, and its area is at least a window tall, so a shorter
 * breakdown can't pull the page up (#1484).
 */
export function BreakdownTable({
  site,
  window,
  by,
  offered,
  children,
}: {
  site: ProgressSite;
  window: ProgressWindow;
  by: ShownBreakdown;
  /** TOPIC's and GRAMMAR's rows, and neither switch when it has none. */
  offered: OfferedRows;
  children: ReactNode;
}) {
  const { t } = site;

  return (
    <div className={b.area}>
      <section aria-labelledby="breakdown-name" className={b.table}>
        <div className={b.top}>
          <h2 id="breakdown-name" className={p.name}>
            {t("progressPage.breakdown.name")}
          </h2>
          <BreakdownSwitch
            site={site}
            window={window}
            by={by}
            offered={offered}
          />
        </div>
        {children}
      </section>
    </div>
  );
}
