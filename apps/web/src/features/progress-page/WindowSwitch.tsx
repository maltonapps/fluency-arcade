import type { ShownBreakdown } from "@fluency-arcade/core/features/progress-page/breakdown";
import {
  type ProgressWindow,
  WINDOWS,
} from "@fluency-arcade/core/features/progress-page/progressSeries";
import Link from "next/link";
import { getTranslations } from "next-intl/server";

import { LockIcon } from "@/components/icons/LockIcon";

import { LockedLink } from "../premium/LockedLink";
import { progressHref } from "./progressUrl";

import l from "../premium/locked.module.css";
import p from "./progress.module.css";

/**
 * The window switch (board Pg53D): 4 WEEKS, 3 MONTHS, ALL TIME, each a link
 * to its URL so the server renders it and Back and reload keep it; it
 * keeps the breakdown table's switch. While they are locked, 3 MONTHS and
 * ALL TIME open the premium screen.
 */
export async function WindowSwitch({
  window,
  by,
  locked,
}: {
  window: ProgressWindow;
  by: ShownBreakdown;
  locked: boolean;
}) {
  const t = await getTranslations();

  return (
    <nav aria-label={t("progressPage.windowLabel")} className={p.switch}>
      {WINDOWS.map((w) => {
        const name = t(`progressPage.windows.${w}`);

        return locked && w !== "4w" ? (
          <LockedLink
            key={w}
            name={name}
            from={progressHref("4w")}
            className={`${p.switchLink} ${p.switchLocked}`}
          >
            <span>{name}</span>
            <LockIcon className={l.lock} />
          </LockedLink>
        ) : (
          <Link
            key={w}
            href={progressHref(w, by)}
            scroll={false}
            aria-current={w === window ? "page" : undefined}
            className={w === window ? p.switchOn : p.switchLink}
          >
            {name}
          </Link>
        );
      })}
    </nav>
  );
}
