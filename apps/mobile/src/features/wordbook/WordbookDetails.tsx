import type {
  GroupedEntry,
  WordbookDetail,
} from "@fluency-arcade/core/features/wordbook/wordbook";
import { dayDateText } from "@fluency-arcade/core/lib/dayText";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { useQuery } from "@tanstack/react-query";
import { StyleSheet, Text, View } from "react-native";
import { useLocale, useTranslations } from "use-intl";

import { unanswered } from "@/features/account/readLimit";
import { colors, fonts } from "@/theme/theme";

import { ByGame } from "./ByGame";
import { CardFoot } from "./CardFoot";
import { CardLead } from "./CardLead";
import { LockedByGame } from "./LockedByGame";
import { wordStatsQuery } from "./wordbookQueries";

/**
 * An opened row, as the web's (round 55, M3 · final): a white card in the
 * row's lavender frame with its label, the chance it is answered right today
 * and when it comes back, four facts, then BY GAME. The round log's part comes
 * from the word stats route; the card opens once it arrives or fails, so it
 * opens at its final height and never grows. Its footer holds the charts'
 * key and MORE ›, which opens the word's stats page (#1049). Both are
 * locked for a free account (#1435).
 */
export function WordbookDetails({
  pack,
  entry,
  at,
}: {
  pack: LanguagePack;
  entry: GroupedEntry;
  /** When the labels were worked out, which the comes-back line counts from. */
  at: Date;
}) {
  const t = useTranslations();
  const lang = useLocale();
  const { data, isError, isPaused } = useQuery(
    wordStatsQuery(pack.meta.id, entry.itemId),
  );

  if (!data && !unanswered({ isError, isPaused })) {
    return null;
  }

  const ready: WordbookDetail | null = data ?? null;
  // RIGHT, FIRST SEEN and LAST PLAYED are the row's own item stats, so they
  // show even when the round log's part failed.
  const facts = [
    {
      label: t("wordbook.card.right"),
      value: String(entry.right),
      unit: t("wordbook.card.rightOf", { total: entry.right + entry.misses }),
    },
    {
      label: t("wordbook.card.streak"),
      value: ready ? String(ready.rightInARow) : t("wordbook.none"),
      unit: ready ? t("wordbook.card.inARow") : "",
    },
    {
      label: t("wordbook.firstSeen"),
      value: dayDateText(entry.firstSeenAt, lang, t),
      unit: "",
    },
    {
      label: t("wordbook.card.lastPlayed"),
      value: dayDateText(entry.lastAt, lang, t),
      unit: "",
    },
  ];

  return (
    <View style={styles.details}>
      <View style={styles.card}>
        <CardLead entry={entry} at={at} recall={ready?.recall ?? null} />
        <View style={styles.facts}>
          {facts.map((f, i) => (
            <View
              key={f.label}
              accessible
              style={[styles.fact, i % 2 === 1 && styles.factEven]}
            >
              <Text style={styles.factLabel}>{f.label}</Text>
              <Text style={styles.factValue}>
                {f.value}
                {f.unit && <Text style={styles.unit}> {f.unit}</Text>}
              </Text>
            </View>
          ))}
        </View>
        {ready && ready.lanes.games.length > 0 && (
          <ByGame pack={pack} lanes={ready.lanes} />
        )}
        {ready?.locked && ready.locked.games.length > 0 && (
          <LockedByGame pack={pack} games={ready.locked.games} />
        )}
        <CardFoot
          pack={pack}
          itemId={entry.itemId}
          chartKey={Boolean(ready && ready.lanes.games.length > 0)}
          locked={ready?.locked !== undefined}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  details: {
    marginBottom: 14,
    // The card sits 8pt inside the row's lavender frame (round 55's `unit.pad`).
    paddingHorizontal: 8,
    paddingBottom: 8,
    backgroundColor: colors.track,
  },
  card: {
    gap: 14,
    paddingHorizontal: 12,
    paddingTop: 18,
    paddingBottom: 22,
    backgroundColor: colors.white,
    borderWidth: 2,
    borderColor: colors.line,
  },
  // A 2 × 2 grid, rules between the cells.
  facts: {
    flexDirection: "row",
    flexWrap: "wrap",
    rowGap: 14,
    borderTopWidth: 2,
    borderColor: colors.line,
  },
  fact: {
    width: "50%",
    gap: 6,
    paddingVertical: 10,
    borderBottomWidth: 2,
    borderColor: colors.line,
  },
  factEven: { paddingLeft: 14, borderLeftWidth: 2 },
  factLabel: {
    fontFamily: fonts.pixelBold,
    fontSize: 12,
    letterSpacing: 2,
    color: colors.muted,
  },
  factValue: { fontFamily: fonts.pixelBold, fontSize: 20, color: colors.ink },
  unit: { fontFamily: fonts.pixel, fontSize: 13, color: colors.softInk },
});
