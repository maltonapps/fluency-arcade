import { rowKeys } from "@fluency-arcade/core/features/progress-page/breakdown";
import { rowName } from "@fluency-arcade/core/features/progress-page/rowName";
import { getPackShell } from "@fluency-arcade/core/packs/index";
import { StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { LockedPress } from "@/features/premium/LockedPress";
import { lockedStyles } from "@/features/premium/lockedStyles";
import { LockIcon } from "@/features/premium/LockIcon";
import { isNarrow } from "@/lib/narrowText";
import { useScreenSize } from "@/lib/useScreenSize";
import { colors, fonts } from "@/theme/theme";

import { progressStyles as p } from "./progressStyles";

/** Its cards, and each one's block as a share of the card, as round 80's page draws them. */
const BLOCKS = ["80%", "60%", "90%", "70%"] as const;

/** SKILL's first rows are the word types, the same in every pack. */
const ROWS = rowKeys("skill", { topics: [], grammar: [], groups: [] }).slice(
  0,
  BLOCKS.length,
);

/** BREAKDOWN for a free account (the web's `LockedBreakdown`): SKILL's first four rows by name, two by two, a block and a lock each. */
export function LockedBreakdown({ packId }: { packId: string }) {
  const t = useTranslations();
  const pack = getPackShell(packId);
  const { width, fontScale } = useScreenSize();
  const narrow = isNarrow(width, fontScale);

  return (
    <View style={styles.breakdown}>
      <Text accessibilityRole="header" style={[p.name, styles.title]}>
        {t("progressPage.breakdown.name")}
      </Text>
      <View style={styles.cards}>
        {ROWS.map((k, i) => {
          // The keys were asked for by SKILL, so none is a grammar point.
          const name = k.by === "grammar" ? "" : rowName(k, pack, t).name;

          return (
            <LockedPress
              key={k.key}
              name={name}
              style={[styles.card, narrow && styles.cardNarrow]}
            >
              <View style={[styles.top, narrow && styles.topNarrow]}>
                <Text style={[styles.name, narrow && styles.nameNarrow]}>
                  {name}
                </Text>
                <LockIcon />
              </View>
              <View style={[lockedStyles.ghost, { width: BLOCKS[i] }]} />
            </LockedPress>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  breakdown: { gap: 12, marginRight: 8, marginBottom: 8 },
  title: { color: colors.board },
  cards: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  card: {
    flexBasis: "40%",
    flexGrow: 1,
    justifyContent: "space-between",
    gap: 12,
    padding: 12,
    backgroundColor: colors.board,
    borderWidth: 3,
    borderColor: colors.ink,
  },
  // So a long word type (PRZYMIOTNIKI) keeps one line beside its lock.
  cardNarrow: { paddingHorizontal: 10 },
  topNarrow: { gap: 4 },
  nameNarrow: { fontSize: 12, letterSpacing: 0 },
  top: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 8,
  },
  name: {
    flexShrink: 1,
    fontFamily: fonts.pixelBold,
    fontSize: 13,
    lineHeight: 16,
    letterSpacing: 1,
    color: colors.muted,
  },
});
