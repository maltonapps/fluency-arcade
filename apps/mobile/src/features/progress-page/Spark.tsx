import type { BreakdownRow as Row } from "@fluency-arcade/core/features/progress-page/breakdown";
import { sparkHeights } from "@fluency-arcade/core/features/progress-page/chartScale";
import { StyleSheet, View } from "react-native";
import Svg, { Line } from "react-native-svg";

import { colors } from "@/theme/theme";

import { progressStyles as p } from "./progressStyles";

/** The spark's height. */
const SPARK_H = 26;

/** The row's small chart: SOLID items at each point of the window (a grammar row's share right: a point without answers an empty slot, a 0% one a 1px bar); a dashed line in its first week or never played, a flat block while loading. */
export function Spark({ row }: { row: Row | null }) {
  if (!row) {
    return <View style={[p.block, styles.spark]} />;
  }

  if (!row.series || row.series.firstWeek) {
    return (
      <Svg height={SPARK_H} width="100%">
        <Line
          x1={0}
          x2="100%"
          y1={SPARK_H - 1}
          y2={SPARK_H - 1}
          stroke={colors.line}
          strokeWidth={2}
          strokeDasharray="6 4"
        />
      </Svg>
    );
  }

  const heights = sparkHeights(row.by, row.series.points);
  const last = heights.length - 1;

  return (
    <View aria-hidden style={[styles.spark, styles.sparkBars]}>
      {heights.map((h, i) =>
        // Fixed while shown: one bar per point, oldest first.
        h === null ? (
          <View key={i} style={styles.sparkGap} />
        ) : (
          <View
            key={i}
            style={[
              styles.sparkBar,
              i === last && styles.sparkNow,
              { height: `${String(100 * h)}%`, minHeight: 1 },
            ]}
          />
        ),
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  spark: { height: SPARK_H },
  sparkBars: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 1,
    borderBottomWidth: 2,
    borderColor: colors.ink,
  },
  sparkBar: { flex: 1, backgroundColor: colors.line },
  sparkGap: { flex: 1 },
  sparkNow: { backgroundColor: colors.player },
});
