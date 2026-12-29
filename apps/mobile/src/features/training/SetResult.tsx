import type { TrainingSet } from "@fluency-arcade/core/features/training/training";
import { StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { useWide } from "@/lib/WideScreen";
import { colors, fonts } from "@/theme/theme";

import { TrainingBar } from "./TrainingBar";

/** A set's line: its name, a part of the bar for each word, and its count; on a phone the bar is under the other two. */
export function SetResult({
  name,
  set,
  tablet,
  last,
}: {
  name: string;
  set: TrainingSet;
  tablet: boolean;
  last: boolean;
}) {
  const t = useTranslations();
  const wide = useWide() !== null;
  const text = [styles.resultText, tablet && !wide && styles.tabletResultText];
  const bar = (
    <TrainingBar
      parts={set.itemIds.map((id) =>
        set.right?.includes(id) ? "right" : "missed",
      )}
      style={[tablet ? styles.tabletBar : styles.bar, wide && wideStyles.bar]}
    />
  );
  const count = (
    // The bar says it to screen readers.
    <Text
      aria-hidden
      style={[text, tablet && styles.tabletCount, wide && wideStyles.count]}
    >
      {t("study.count", {
        n: set.right?.length ?? 0,
        total: set.itemIds.length,
      })}
    </Text>
  );

  return (
    <View
      style={[
        styles.result,
        tablet && styles.tabletResult,
        wide && wideStyles.result,
        last && styles.lastResult,
      ]}
    >
      {tablet ? (
        <>
          <Text style={[text, styles.tabletResultName]}>{name}</Text>
          {bar}
          {count}
        </>
      ) : (
        <>
          <View style={styles.resultLine}>
            <Text style={[text, styles.resultName]}>{name}</Text>
            {count}
          </View>
          {bar}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  result: {
    flexGrow: 1,
    justifyContent: "center",
    gap: 8,
    minHeight: 60,
    paddingVertical: 6,
    borderBottomWidth: 2,
    borderColor: colors.track,
  },
  tabletResult: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-start",
    gap: 0,
    minHeight: 50,
  },
  lastResult: { borderBottomWidth: 0 },
  resultLine: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    gap: 12,
  },
  resultText: {
    fontFamily: fonts.pixelBold,
    fontSize: 13,
    letterSpacing: 1,
    color: colors.ink,
  },
  tabletResultText: { fontSize: 16 },
  resultName: { flexShrink: 1 },
  tabletResultName: { flex: 1, paddingRight: 12 },
  bar: { height: 16 },
  tabletBar: { flex: 1.25, height: 16 },
  tabletCount: { width: 80, textAlign: "right" },
});

/** The desktop sizes over a tablet's. */
const wideStyles = StyleSheet.create({
  // The lines share the height.
  result: { flexBasis: 0, minHeight: 40, paddingVertical: 0 },
  bar: { height: 13 },
  count: { width: 64 },
});
