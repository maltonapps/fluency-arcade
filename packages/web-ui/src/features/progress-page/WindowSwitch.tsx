import type { ShownBreakdown } from "@fluency-arcade/core/features/progress-page/breakdown";
import {
  type ProgressWindow,
  WINDOWS,
} from "@fluency-arcade/core/features/progress-page/progressSeries";

import { LockIcon } from "../../components/icons/LockIcon.tsx";
import { LockedPart } from "../premium/LockedPart.tsx";
import type { ProgressSite } from "./progressSite.ts";
import { progressHref } from "./progressUrl.ts";

import l from "../premium/locked.module.css";
import p from "./progress.module.css";

/**
 * The window switch (board Pg53D): 4 WEEKS, 3 MONTHS, ALL TIME, each a link
 * to its URL so the server renders it and Back and reload keep it; it
 * keeps the breakdown table's switch. While they are locked, 3 MONTHS and
 * ALL TIME open the premium screen.
 */
export function WindowSwitch({
  site,
  window,
  by,
  locked,
}: {
  site: ProgressSite;
  window: ProgressWindow;
  by: ShownBreakdown;
  locked: boolean;
}) {
  const { t } = site;

  return (
    <nav aria-label={t("progressPage.windowLabel")} className={p.switch}>
      {WINDOWS.map((w) => {
        const name = t(`progressPage.windows.${w}`);

        return locked && w !== "4w" ? (
          <LockedPart
            site={site}
            key={w}
            name={name}
            from={progressHref("4w")}
            className={`${p.switchLink} ${p.switchLocked}`}
          >
            <span>{name}</span>
            <LockIcon className={l.lock} />
          </LockedPart>
        ) : (
          <site.SwitchLink
            key={w}
            href={progressHref(w, by)}
            aria-current={w === window ? "page" : undefined}
            className={w === window ? p.switchOn : p.switchLink}
          >
            {name}
          </site.SwitchLink>
        );
      })}
    </nav>
  );
}
