import { changeChip } from "@fluency-arcade/core/features/progress-page/changeChip";

import type { ProgressSite } from "./progressSite.ts";

import u from "../../components/ui/ui.module.css";
import c from "./charts.module.css";

const TONE = { good: c.chipGood, bad: c.chipBad, flat: c.chipFlat } as const;

/**
 * A change chip (round 73, option B): ▲ or ▼ and the size of the change,
 * green when it is good and red when it is bad; the dash when there is no
 * change to show. `aria` reads the change out in words.
 */
export function Chip({
  site,
  n,
  lowerIsBetter = false,
  unit,
  aria,
}: {
  site: ProgressSite;
  /** The change; null for none to show. */
  n: number | null;
  /** SPEED and TOO SLOW, where going down is good. */
  lowerIsBetter?: boolean;
  /** The change's size with its unit ("27", "6%", "0.3s"). */
  unit: (n: number) => string;
  aria: string | null;
}) {
  const { t } = site;

  if (n === null) {
    return <span className={c.chipFlat}>{t("progressPage.noChange")}</span>;
  }

  const chip = changeChip(n, lowerIsBetter);

  return (
    <span className={TONE[chip.tone]}>
      <span aria-hidden={aria !== null}>
        {t("progressPage.chip", { dir: chip.dir, n: unit(chip.n) })}
      </span>
      {aria !== null && <span className={u.srOnly}>{aria}</span>}
    </span>
  );
}

/** FIRST WEEK, in a chip's place. */
export function FirstWeekTag({ site }: { site: ProgressSite }) {
  const { t } = site;

  return <span className={c.tag}>{t("progressPage.firstWeek")}</span>;
}
