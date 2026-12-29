import type { firstRatings } from "@fluency-arcade/core/features/study/flashcards";
import { RATINGS } from "@fluency-arcade/core/game/fsrs/cardOf";
import { StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { colors, fonts } from "@/theme/theme";

import { RATING_COLORS } from "./Ratings";
import { useSessionWide } from "./useSessionWide";

/** How many of the session's cards were first rated each way: a bar over four tallies. */
export function EndTallies({
  counts,
}: {
  counts: ReturnType<typeof firstRatings>;
}) {
  const t = useTranslations();
  const wide = useSessionWide() !== null;

  return (
    <>
      <View
        accessible
        accessibilityRole="image"
        accessibilityLabel={t("study.end.barAria", counts)}
        style={styles.bar}
      >
        {RATINGS.filter((r) => counts[r] > 0).map((r) => (
          <View
            key={r}
            style={{ flex: counts[r], backgroundColor: RATING_COLORS[r] }}
          />
        ))}
      </View>
      <View style={[styles.tallies, wide && wideStyles.tallies]}>
        {RATINGS.map((r) => (
          <View key={r} style={[styles.tally, wide && wideStyles.tally]}>
            <View style={styles.tallyName}>
              <View
                style={[styles.swatch, { backgroundColor: RATING_COLORS[r] }]}
              />
              <Text style={[styles.tallyText, wide && wideStyles.tallyText]}>
                {t(`study.ratings.${r}`)}
              </Text>
            </View>
            <Text style={[styles.tallyCount, wide && wideStyles.tallyCount]}>
              {counts[r]}
            </Text>
          </View>
        ))}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: "row",
    height: 24,
    borderWidth: 3,
    borderColor: colors.ink,
  },
  tallies: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  tally: {
    flexBasis: "45%",
    flexGrow: 1,
    gap: 6,
    padding: 10,
    borderWidth: 3,
    borderColor: colors.ink,
  },
  tallyName: { flexDirection: "row", alignItems: "center", gap: 6 },
  swatch: { width: 10, height: 10, borderWidth: 1, borderColor: colors.ink },
  tallyText: {
    flexShrink: 1,
    fontFamily: fonts.pixel,
    fontSize: 12,
    letterSpacing: 1,
    color: colors.ink,
  },
  tallyCount: { fontFamily: fonts.pixelBold, fontSize: 22, color: colors.ink },
});

/** The desktop sizes over `styles`. */
const wideStyles = StyleSheet.create({
  tallies: { flexWrap: "nowrap", gap: 8 },
  tally: {
    flexBasis: 0,
    gap: 4,
    paddingVertical: 8,
    backgroundColor: colors.white,
  },
  tallyText: { fontSize: 13, color: colors.softInk },
  tallyCount: { fontSize: 26, lineHeight: 26 },
});
