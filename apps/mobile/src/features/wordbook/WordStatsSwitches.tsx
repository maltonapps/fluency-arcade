import {
  SPEED_RANGES,
  type SpeedRange,
} from "@fluency-arcade/core/features/wordbook/speedLanes";
import {
  chipGames,
  gamesParam,
} from "@fluency-arcade/core/features/wordbook/speedParams";
import { useRouter } from "expo-router";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { colors, fonts, pixelShadow } from "@/theme/theme";

import { GameMarker } from "./GameMarker";

/**
 * The time range switch: 7 DAYS, 30 DAYS, ALL TIME, each setting the
 * screen's `range` route param (left out at 30 DAYS), as the web's links
 * set its URL. In the skeleton (`range` null) no range is on and it does
 * nothing.
 */
export function RangeSwitch({ range }: { range: SpeedRange | null }) {
  const t = useTranslations();
  const router = useRouter();

  return (
    <View
      accessibilityRole="tablist"
      accessibilityLabel={t("wordStats.rangeLabel")}
      style={styles.switch}
    >
      {SPEED_RANGES.map((r, i) => {
        const on = r === range;

        return (
          <Pressable
            key={r}
            accessibilityRole="tab"
            aria-selected={on}
            disabled={range === null}
            onPress={() =>
              router.setParams({ range: r === "30d" ? undefined : r })
            }
            style={[
              styles.option,
              i > 0 && styles.optionAfter,
              on && styles.optionOn,
            ]}
          >
            <Text style={[styles.optionText, on && styles.optionTextOn]}>
              {t(`wordStats.ranges.${r}`)}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/**
 * The compare chips: one per game and direction, in its colour and marker,
 * each turning its game off or on the TYPICAL SPEED chart through the
 * screen's `games` route param (left out with every game on). The last game
 * on can't be turned off, so one always stays on; one game keeps its one
 * chip, the chart line's key, so the row is always there. The row scrolls
 * sideways when the chips don't fit.
 */
export function CompareChips({
  chosen,
  games,
}: {
  chosen: readonly string[];
  games: { key: string; look: number; name: string }[];
}) {
  const t = useTranslations();
  const router = useRouter();
  const keys = games.map((g) => g.key);

  return (
    <ScrollView
      horizontal
      accessibilityLabel={t("wordStats.gamesLabel")}
      showsHorizontalScrollIndicator={false}
      style={styles.chips}
      contentContainerStyle={styles.chipsRow}
    >
      {games.map((g) => {
        const on = chosen.includes(g.key);
        const next = chipGames(chosen, keys, g.key);

        return (
          <Pressable
            key={g.key}
            accessibilityRole="checkbox"
            aria-checked={on}
            aria-disabled={!next}
            disabled={!next}
            onPress={() =>
              next && router.setParams({ games: gamesParam(next, keys) })
            }
            style={[styles.chip, on ? styles.chipOn : styles.chipOff]}
          >
            <GameMarker look={g.look} filled faded={!on} />
            <Text style={[styles.chipText, !on && styles.chipTextOff]}>
              {g.name}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  // Full width, ink edged, with the web's hard shadow; 4pt kept for it on the right.
  switch: {
    flexDirection: "row",
    marginRight: 4,
    borderWidth: 3,
    borderColor: colors.ink,
    boxShadow: pixelShadow(4, colors.ink),
  },
  option: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 40,
    paddingHorizontal: 4,
    backgroundColor: colors.board,
  },
  optionAfter: { borderLeftWidth: 3, borderColor: colors.ink },
  optionOn: { backgroundColor: colors.ink },
  // A name too long for its third of a narrow phone wraps, inside the tab's height.
  optionText: {
    fontFamily: fonts.pixelBold,
    fontSize: 13,
    lineHeight: 17,
    letterSpacing: 1,
    color: colors.ink,
    textAlign: "center",
  },
  optionTextOn: { color: colors.board },
  // One line of one height, as the skeleton's block.
  chips: { flexGrow: 0, height: 56 },
  chipsRow: { gap: 8, alignItems: "flex-start", paddingRight: 3 },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    minHeight: 40,
    paddingHorizontal: 12,
    borderWidth: 2,
  },
  chipOn: {
    backgroundColor: colors.board,
    borderColor: colors.ink,
    boxShadow: pixelShadow(3, colors.ink),
  },
  chipOff: { backgroundColor: colors.white, borderColor: colors.line },
  chipText: {
    fontFamily: fonts.pixelBold,
    fontSize: 12,
    letterSpacing: 1,
    color: colors.ink,
    textTransform: "uppercase",
  },
  chipTextOff: { color: colors.muted },
});
