import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { useFocusEffect, useRouter } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { LockedPress } from "@/features/premium/LockedPress";
import { LockIcon } from "@/features/premium/LockIcon";
import { useInFlight } from "@/lib/useInFlight";
import { colors, fonts } from "@/theme/theme";

import { StatsKey } from "./StatsKey";

const MORE_SLOP = { top: 12, bottom: 12, left: 12, right: 12 };

/** An opened row's footer, the web card's: its charts' key, and MORE › on the right, which opens the word's stats page, premium for a free account (`locked`). */
export function CardFoot({
  pack,
  itemId,
  chartKey,
  locked,
}: {
  pack: LanguagePack;
  itemId: string;
  /** Whether BY GAME shows, whose charts the key reads. */
  chartKey: boolean;
  locked: boolean;
}) {
  const t = useTranslations();
  const router = useRouter();
  // One page a press: a double tap would push it twice.
  const opening = useInFlight<true>();

  // Back on the Wordbook, MORE › opens the page again.
  useFocusEffect(opening.stop);

  return (
    <View style={styles.foot}>
      {chartKey && <StatsKey />}
      {locked ? (
        <LockedPress
          name={t("wordStats.moreAria")}
          hitSlop={MORE_SLOP}
          style={[styles.more, styles.lockedMore]}
        >
          <Text style={[styles.moreText, styles.lockedText]}>
            {t("wordStats.more")}
          </Text>
          <LockIcon />
        </LockedPress>
      ) : (
        <Pressable
          accessibilityRole="link"
          accessibilityLabel={t("wordStats.moreAria")}
          hitSlop={MORE_SLOP}
          onPress={() => {
            if (opening.start(true)) {
              router.push({
                pathname: "/wordbook/[itemId]",
                params: { itemId, pack: pack.meta.id },
              });
            }
          }}
          style={styles.more}
        >
          <Text style={styles.moreText}>{t("wordStats.more")} ›</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  foot: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    columnGap: 16,
    rowGap: 8,
  },
  more: { marginLeft: "auto" },
  lockedMore: { flexDirection: "row", alignItems: "center", gap: 8 },
  lockedText: { color: colors.muted },
  moreText: {
    fontFamily: fonts.pixelBold,
    fontSize: 12,
    letterSpacing: 2,
    color: colors.ink,
  },
});
