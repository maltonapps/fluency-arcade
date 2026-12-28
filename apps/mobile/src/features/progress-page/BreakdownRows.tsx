import {
  type BreakdownRow as Row,
  type RowKey,
  rowKeys,
  type ShownBreakdown,
} from "@fluency-arcade/core/features/progress-page/breakdown";
import {
  offeredIds,
  type OfferedRows,
} from "@fluency-arcade/core/features/progress-page/offeredRows";
import type { ProgressWindow } from "@fluency-arcade/core/features/progress-page/progressSeries";
import {
  grammarRowName,
  rowName,
} from "@fluency-arcade/core/features/progress-page/rowName";
import { getPackShell } from "@fluency-arcade/core/packs/index";
import type { PackShell } from "@fluency-arcade/core/packs/types";
import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { useTranslations } from "use-intl";

import { LangText } from "@/components/LangText";

import { BreakdownRow } from "./BreakdownRow";
import { RowCharts } from "./RowCharts";

/**
 * A row's name, in words for its accessibility label (`spoken`), and how
 * its charts' captions name it (`where`): a grammar row's by its grammar
 * point, its form free to break after each slash (`mon/ma/mes/…`).
 */
function nameOf(
  k: RowKey,
  pack: PackShell,
  offered: OfferedRows,
  t: Parameters<typeof rowName>[2],
): { name: ReactNode; spoken: string; where: string } {
  if (k.by !== "grammar") {
    return rowName(k, pack, t);
  }

  const point = offered.grammar.find((g) => g.id === k.key);

  if (!point) {
    return { name: null, spoken: "", where: "" };
  }

  const { form, meaning, spoken, where } = grammarRowName(point, pack, t);

  return {
    name: (
      <>
        <LangText t={{ ...form, text: form.text.replaceAll("/", "/\u200b") }} />{" "}
        <LangText t={meaning} />
      </>
    ),
    spoken,
    where,
  };
}

/**
 * BREAKDOWN's cards (round 73, option B; the web's `BreakdownCards`), one
 * under another, each opening to its charts; while `rows` loads (null) every name is in place and the
 * figures are flat blocks.
 */
export function Rows({
  packId,
  window,
  by,
  offered,
  rows,
}: {
  packId: string;
  window: ProgressWindow;
  by: ShownBreakdown;
  offered: OfferedRows;
  rows: Row[] | null;
}) {
  const t = useTranslations();
  const pack = getPackShell(packId);
  const entries: { k: RowKey; row: Row | null }[] = rows
    ? rows.map((row) => ({ k: row, row }))
    : rowKeys(by, offeredIds(offered)).map((k) => ({ k, row: null }));

  return (
    <View style={styles.cards}>
      {entries.map(({ k, row }) => {
        const { name, spoken, where } = nameOf(k, pack, offered, t);

        return (
          <BreakdownRow
            key={k.key}
            name={name}
            spoken={spoken}
            point={k.by === "grammar"}
            row={row}
          >
            {row?.series && (
              <RowCharts
                window={window}
                series={row.series}
                where={where}
                solid={k.by !== "grammar"}
              />
            )}
          </BreakdownRow>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  cards: { gap: 10 },
});
