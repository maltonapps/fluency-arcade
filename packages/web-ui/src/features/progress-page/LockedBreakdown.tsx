import { rowKeys } from "@fluency-arcade/core/features/progress-page/breakdown";
import { rowName } from "@fluency-arcade/core/features/progress-page/rowName";
import type { PackShell } from "@fluency-arcade/core/packs/types";

import { LockIcon } from "../../components/icons/LockIcon.tsx";
import { LockedPart } from "../premium/LockedPart.tsx";
import type { ProgressSite } from "./progressSite.ts";
import { progressHref } from "./progressUrl.ts";

import l from "../premium/locked.module.css";
import b from "./breakdown.module.css";
import p from "./progress.module.css";

/** Its cards, and each one's block as a share of the card, as round 80's page draws them. */
const BLOCKS = ["80%", "60%", "90%", "70%"];

/** SKILL's first rows are the word types, the same in every pack. */
const ROWS = rowKeys("skill", { topics: [], grammar: [], groups: [] }).slice(
  0,
  BLOCKS.length,
);

/** BREAKDOWN for a free account (round 80, page 2, option B): SKILL's first four rows by name, a block and a lock each. */
export function LockedBreakdown({
  site,
  pack,
}: {
  site: ProgressSite;
  pack: PackShell;
}) {
  const { t } = site;

  return (
    <section aria-labelledby="breakdown-name">
      <h2 id="breakdown-name" className={`${p.name} ${b.lockedTitle}`}>
        {t("progressPage.breakdown.name")}
      </h2>
      <ul className={b.lockedCards}>
        {ROWS.map((k, i) => {
          // The keys were asked for by SKILL, so none is a grammar point.
          const name = k.by === "grammar" ? "" : rowName(k, pack, t).name;

          return (
            <li key={k.key}>
              <LockedPart
                site={site}
                name={name}
                from={progressHref("4w")}
                className={b.lockedCard}
              >
                <span className={b.lockedName}>
                  {name}
                  <LockIcon className={l.lock} />
                </span>
                <span className={l.ghost} style={{ width: BLOCKS.at(i) }} />
              </LockedPart>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
