import {
  type BreakdownRow,
  type RowKey,
  rowKeys,
  type ShownBreakdown,
} from "@fluency-arcade/core/features/progress-page/breakdown";
import {
  offeredIds,
  type OfferedRows,
} from "@fluency-arcade/core/features/progress-page/offeredRows";
import type { ProgressWindow } from "@fluency-arcade/core/features/progress-page/progressSeries";
import { rowName } from "@fluency-arcade/core/features/progress-page/rowName";
import type { PackShell } from "@fluency-arcade/core/packs/types";

import { BreakdownCard } from "./BreakdownCard.tsx";
import { grammarName } from "./GrammarName.tsx";
import type { ProgressSite } from "./progressSite.ts";
import { RowCharts } from "./RowCharts.tsx";
import { RowHead } from "./RowHead.tsx";

import b from "./breakdown.module.css";

/** A row's name, in words for aria labels (`spoken`), and how its charts' captions name it ("in Word Strike"): a grammar row's by its grammar point. */
function rowNameOf(
  k: RowKey,
  pack: PackShell,
  offered: OfferedRows,
  { t }: ProgressSite,
) {
  if (k.by !== "grammar") {
    return rowName(k, pack, t);
  }

  return grammarName(
    offered.grammar.find((g) => g.id === k.key),
    pack,
    t,
  );
}

/**
 * A card for every row of the breakdown the URL names (round 73, option B),
 * each opening to its own four charts; what each breakdown counts is in the
 * ? dialog. While `rows` loads (null) every name is in place and the
 * figures are flat blocks.
 */
export function BreakdownCards({
  site,
  window,
  by,
  pack,
  offered,
  rows,
}: {
  site: ProgressSite;
  window: ProgressWindow;
  by: ShownBreakdown;
  pack: PackShell;
  offered: OfferedRows;
  /** Null while loading. */
  rows: BreakdownRow[] | null;
}) {
  const entries: { k: RowKey; row: BreakdownRow | null }[] = rows
    ? rows.map((row) => ({ k: row, row }))
    : rowKeys(by, offeredIds(offered)).map((k) => ({ k, row: null }));
  const cards = entries.map(({ k, row }) => {
    const { name, spoken, where } = rowNameOf(k, pack, offered, site);

    return (
      <BreakdownCard
        key={k.key}
        id={k.key}
        head={
          <RowHead
            site={site}
            name={name}
            spoken={spoken}
            point={k.by === "grammar"}
            row={row}
          />
        }
        unplayed={row !== null && row.series === null}
        charts={
          row?.series ? (
            <RowCharts
              site={site}
              window={window}
              series={row.series}
              where={where}
              solid={k.by !== "grammar"}
            />
          ) : null
        }
      />
    );
  });

  return <ol className={b.cards}>{cards}</ol>;
}
