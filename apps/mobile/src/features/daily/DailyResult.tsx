import type { DailyStatus } from "@fluency-arcade/core/features/daily/daily";
import type { DuelState } from "@fluency-arcade/core/game/duel";
import { progressSquares } from "@fluency-arcade/core/game/progressSquares";
import { StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { useWide } from "@/lib/WideScreen";
import { colors, fonts } from "@/theme/theme";

import { DailyStreak } from "./DailyStreak";
import { DailyTile } from "./DailyTile";

/** A daily challenge's status once its run is sent: `status` null when the run wasn't kept (offline). */
export type DailyLoad = { status: DailyStatus | null };

/**
 * A daily challenge's result under DAILY DONE (round 69, option A with C's
 * motion, board Dd69FinalPhone, as the web app builds it): the scoreboard,
 * a tile for each of the day's items sharing the row and the count, then
 * the streak card, beside it where a desktop's row has the room.
 */
export function DailyResult({
  state,
  load,
}: {
  state: DuelState;
  /** Undefined while the run is being sent. */
  load: DailyLoad | undefined;
}) {
  const t = useTranslations();
  const wide = useWide() !== null;
  const squares = progressSquares(state);
  const right = squares.filter((s) => s === "right").length;

  return (
    <View style={[styles.result, wide && wideStyles.result]}>
      <View
        accessible
        accessibilityRole="image"
        accessibilityLabel={t("daily.rightAria", {
          n: right,
          total: squares.length,
        })}
        style={[styles.score, wide && wideStyles.score]}
      >
        <View style={[styles.tiles, wide && wideStyles.tiles]}>
          {/* Index keys: one tile per item of the day's set, fixed once it's done. */}
          {squares.map((square, i) => (
            <DailyTile
              key={i}
              right={square === "right"}
              side={wide ? 46 : undefined}
              style={wide ? undefined : styles.tile}
            />
          ))}
        </View>
        <View style={styles.count}>
          <Text style={[styles.countNumber, wide && wideStyles.countNumber]}>
            {t("daily.count", { n: right, total: squares.length })}
          </Text>
          <Text style={[styles.label, wide && wideStyles.label]}>
            {right === squares.length ? t("daily.perfect") : t("daily.right")}
          </Text>
        </View>
      </View>
      <DailyStreak load={load} />
    </View>
  );
}

const styles = StyleSheet.create({
  result: { gap: 16, paddingBottom: 4 },
  score: { flexDirection: "row", alignItems: "center", gap: 14 },
  // The tiles share the row's width, square.
  tiles: { flex: 1, flexDirection: "row", gap: 7 },
  tile: { flex: 1, aspectRatio: 1 },
  count: { gap: 6 },
  countNumber: {
    fontFamily: fonts.pixelBold,
    fontSize: 30,
    lineHeight: 30,
    color: colors.ink,
  },
  label: {
    fontFamily: fonts.pixelBold,
    fontSize: 13,
    letterSpacing: 2,
    color: colors.muted,
  },
});

/** The desktop sizes over `styles`. */
const wideStyles = StyleSheet.create({
  result: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 20,
  },
  score: { gap: 20 },
  tiles: { flex: 0, flexBasis: "auto", gap: 8 },
  countNumber: { fontSize: 34, lineHeight: 34 },
  label: { fontSize: 11.5 },
});
