import type { WordbookBoards } from "@fluency-arcade/core/features/wordbook/wordbook";
import { StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { colors } from "@/theme/theme";

import { boardStyles } from "./boardStyles";
import { type Counts, CountTiles } from "./CountTiles";
import { ProgressCharts } from "./ProgressCharts";
import { ProgressLinks } from "./ProgressLinks";

/** Weeks to lay the skeleton's unseen lines out with, as long as an account's usual ones. */
const STILL_WEEKS: WordbookBoards["weeks"] = [10, 12, 14, 16, 18, 28].map(
  (solid) => ({ solid, right: solid / 50 }),
);

/**
 * PROGRESS, first on the Wordbook (round 79, option A): the counts, each
 * scrolling to its group, with PRACTISE beside DUE's (`CountTiles`), over
 * the SOLID ITEMS and RIGHT ANSWERS charts. In the account's first week, a
 * line takes the charts' place. GALLERY and ALL PROGRESS under them open the
 * gallery and the Progress page. While the Wordbook loads (`loaded` null) it is its own skeleton: the
 * names in place and flat blocks over the numbers' and charts' own lines, so
 * nothing jumps when they arrive.
 */
export function ProgressBoard({
  loaded,
}: {
  loaded: (Counts & { weeks: WordbookBoards["weeks"] }) | null;
}) {
  const t = useTranslations();
  const weeks = loaded?.weeks ?? STILL_WEEKS;
  const firstWeek = weeks.length <= 1;

  return (
    <View style={boardStyles.board}>
      <View style={boardStyles.head}>
        <Text accessibilityRole="header" style={boardStyles.title}>
          {t("wordbook.progress.title")}
        </Text>
        <Text style={[boardStyles.since, !loaded && styles.unseen]}>
          {firstWeek
            ? t("wordbook.progress.firstWeek")
            : t("wordbook.progress.weeks", { n: weeks.length })}
        </Text>
      </View>
      <CountTiles loaded={loaded} />
      {firstWeek ? (
        <Text style={[boardStyles.text, styles.muted]}>
          {t("wordbook.progress.firstWeekBody")}
        </Text>
      ) : (
        <ProgressCharts weeks={weeks} still={!loaded} />
      )}
      <ProgressLinks still={!loaded} />
    </View>
  );
}

const styles = StyleSheet.create({
  unseen: { opacity: 0 },
  muted: { color: colors.softInk },
});
