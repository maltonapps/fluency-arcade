import { secondsText } from "@fluency-arcade/core/features/wordbook/rowText";
import {
  gameKey,
  type WordLanes,
} from "@fluency-arcade/core/features/wordbook/speedLanes";
import { gameWayText } from "@fluency-arcade/core/features/wordbook/wayText";
import { dayDateText } from "@fluency-arcade/core/lib/dayText";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { StyleSheet, Text, View } from "react-native";
import { useLocale, useTranslations } from "use-intl";

import { colors, fonts } from "@/theme/theme";

import { byGameStyles as b } from "./byGameStyles";
import { LaneChart } from "./LaneChart";

/**
 * BY GAME, as the web's card at phone width (#1050): one row per game and
 * direction with its count and typical speed, its speed lanes chart over
 * ALL TIME full width under them; the card's footer holds the key
 * (`StatsKey`).
 */
export function ByGame({
  pack,
  lanes,
}: {
  pack: LanguagePack;
  /** At least one game. */
  lanes: WordLanes;
}) {
  const t = useTranslations();
  const lang = useLocale();
  const from = dayDateText(lanes.firstDay, lang, t, lanes.at);

  return (
    <View style={b.byGame}>
      <Text accessibilityRole="header" style={b.head}>
        {t("wordbook.card.byGame")}
      </Text>
      {lanes.games.map((g, look) => {
        const way = gameWayText(t, pack.meta, g);

        return (
          <View key={gameKey(g)} style={b.game}>
            <View style={b.top}>
              <View accessible style={styles.name}>
                <Text style={[b.way, g.weak && styles.weak]}>{way}</Text>
                <Text style={[styles.count, g.weak && styles.weak]}>
                  {t(
                    g.weak
                      ? "wordbook.card.gameCountWeak"
                      : "wordbook.card.gameCount",
                    { right: g.right, total: g.total },
                  )}
                </Text>
              </View>
              <View accessible style={styles.typical}>
                <Text style={styles.typicalValue}>
                  {secondsText(g.typicalMs, t)}
                </Text>
                <Text style={styles.typicalLabel}>
                  {t("wordbook.card.typical")}
                </Text>
              </View>
            </View>
            <LaneChart
              series={[{ look, name: way, slots: g.slots }]}
              from={from}
              mini
            />
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  name: { flex: 1, gap: 2 },
  count: {
    fontFamily: fonts.pixel,
    fontSize: 12,
    letterSpacing: 1,
    color: colors.muted,
  },
  weak: { color: colors.wrongInk },
  typical: { alignItems: "flex-end", gap: 1 },
  typicalValue: {
    fontFamily: fonts.pixelBold,
    fontSize: 20,
    lineHeight: 22,
    color: colors.ink,
  },
  typicalLabel: {
    fontFamily: fonts.pixelBold,
    fontSize: 12,
    letterSpacing: 1,
    color: colors.muted,
  },
});
