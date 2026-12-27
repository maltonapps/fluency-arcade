import { StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { colors } from "@/theme/theme";

import { KindSwitch } from "./KindSwitch";
import { Panel } from "./Panel";
import { ProgressBoard } from "./ProgressBoard";

/** Each skeleton row's word block widths, so the column doesn't read as one bar. */
const WIDTHS = [96, 72, 120, 84, 64] as const;

/**
 * The Wordbook while the pack's words and the account's Wordbook load
 * (board Wb52, loading): PROGRESS with its names and flat blocks where the
 * numbers go, then the panel with the tools' and rows' blocks under WORDS /
 * PHRASES, drawn as WORDS. No spinner; hidden from screen readers but for
 * one LOADING… line.
 */
export function WordbookSkeleton() {
  const t = useTranslations();

  return (
    <>
      <Text
        accessibilityRole="text"
        accessibilityLiveRegion="polite"
        style={styles.status}
      >
        {t("wordbook.loading")}
      </Text>
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={styles.skeleton}
      >
        <ProgressBoard loaded={null} />
        <Panel>
          <KindSwitch />
          <View style={styles.tools}>
            <View style={[styles.block, styles.search]} />
            <View style={[styles.block, styles.filter]} />
          </View>
          <View style={styles.rows}>
            {WIDTHS.map((width) => (
              <View key={width} style={styles.row}>
                <View style={[styles.block, styles.target, { width }]} />
                <View style={[styles.block, styles.base]} />
                <View style={styles.meta}>
                  <View style={[styles.block, styles.metaMain]} />
                  <View style={[styles.block, styles.metaSub]} />
                </View>
              </View>
            ))}
          </View>
        </Panel>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  // Read out, not shown: the blocks are what a sighted player sees.
  status: { position: "absolute", width: 1, height: 1, opacity: 0 },
  skeleton: { gap: 16 },
  block: { backgroundColor: colors.track },
  tools: { flexDirection: "row", gap: 8, padding: 12, paddingBottom: 0 },
  search: { flex: 1, height: 44 },
  filter: { width: 120, height: 44 },
  rows: { marginTop: 12, borderTopWidth: 3, borderColor: colors.ink },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    height: 55,
    paddingHorizontal: 12,
    borderBottomWidth: 3,
    borderColor: colors.track,
  },
  target: { height: 20 },
  base: { width: 56, height: 14 },
  meta: { flex: 1, alignItems: "flex-end", gap: 6 },
  metaMain: { width: 48, height: 16 },
  metaSub: { width: 64, height: 10 },
});
