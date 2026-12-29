import type {
  Band,
  BandResult,
} from "@fluency-arcade/core/features/level-check/levelCheck";
import type { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { colors, fonts } from "@/theme/theme";

import { useLevelWide } from "./levelStyles";

const BANDS: readonly Band[] = [1, 2, 3];

/** A row's dot and status: passed, the band at the player's level, checked but not passed, or not checked. */
type Status = "passed" | "here" | "failed" | "unchecked";

const DOT: Record<Status, string> = {
  passed: colors.player,
  here: colors.accent,
  failed: colors.white,
  unchecked: colors.white,
};

function statusOf(band: Band, level: number, result: BandResult | undefined) {
  if (result && band <= level) {
    return "passed";
  }

  if (band === level + 1) {
    return "here";
  }

  return result ? "failed" : "unchecked";
}

/** One row of a result's list: its dot, its name and its stat. */
export function ResultRow({
  dot,
  name,
  stat,
  muted = false,
  first = false,
}: {
  dot: string;
  name: string;
  stat: string;
  muted?: boolean;
  /** The top row, with no line above it. */
  first?: boolean;
}) {
  const wide = useLevelWide() !== null;

  return (
    <View
      accessible
      style={[styles.row, wide && styles.wideRow, !first && styles.below]}
    >
      <View style={[styles.dot, { backgroundColor: dot }]} />
      <Text style={[styles.name, wide && styles.wideText]}>{name}</Text>
      <Text
        style={[styles.stat, wide && styles.wideText, muted && styles.muted]}
      >
        {stat}
      </Text>
    </View>
  );
}

/** A result's list of rows, in its white box. */
export function ResultRows({ children }: { children: ReactNode }) {
  return <View style={styles.rows}>{children}</View>;
}

/** The quick check's row of a result's list: its words right, of how many asked. */
export function QuickRow({ quick }: { quick: { right: number; of: number } }) {
  const t = useTranslations();
  const long = useLevelWide() !== null;

  return (
    <ResultRow
      dot={colors.player}
      name={t("levelCheck.quickHeading")}
      stat={t(long ? "levelCheck.quickRight" : "levelCheck.quickRightShort", {
        n: quick.right,
        of: quick.of,
      })}
    />
  );
}

/**
 * The result's list (board Lv59BPhone): each band, passed, at your level or
 * not checked, with the real words tapped, and the quick check's score, in
 * short words but on a desktop.
 */
export function BandRows({
  checked,
  level,
  quick,
}: {
  checked: readonly BandResult[];
  level: number;
  quick: { right: number; of: number } | null;
}) {
  const t = useTranslations();
  const long = useLevelWide() !== null;

  const statText = (status: Status, r: BandResult | undefined) => {
    const counts = { n: r?.known.length ?? 0, of: r?.real ?? 0 };

    switch (status) {
      case "passed":
        return t(long ? "levelCheck.passed" : "levelCheck.passedShort", counts);
      case "here":
        return r
          ? t(
              long ? "levelCheck.yourLevel" : "levelCheck.yourLevelShort",
              counts,
            )
          : t("levelCheck.yourLevelUnchecked");
      case "failed":
        return t("levelCheck.notPassed", counts);
      case "unchecked":
        return t("levelCheck.notChecked");
    }
  };

  return (
    <ResultRows>
      {BANDS.map((band) => {
        const r = checked.find((b) => b.band === band);
        const status = statusOf(band, level, r);

        return (
          <ResultRow
            key={band}
            dot={DOT[status]}
            name={t(
              long
                ? `levelCheck.bands.${band}`
                : `levelCheck.bandsShort.${band}`,
            )}
            stat={statText(status, r)}
            muted={status === "unchecked"}
            first={band === 1}
          />
        );
      })}
      {quick && <QuickRow quick={quick} />}
    </ResultRows>
  );
}

const styles = StyleSheet.create({
  rows: {
    backgroundColor: colors.white,
    borderWidth: 3,
    borderColor: colors.ink,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    height: 42,
    paddingHorizontal: 12,
  },
  wideRow: { height: 46 },
  wideText: { fontSize: 14 },
  below: { borderTopWidth: 2, borderColor: colors.track },
  dot: { width: 14, height: 14, borderWidth: 3, borderColor: colors.ink },
  name: {
    flex: 1,
    fontFamily: fonts.pixel,
    fontSize: 12,
    letterSpacing: 1,
    color: colors.ink,
  },
  stat: {
    fontFamily: fonts.pixelBold,
    fontSize: 12,
    letterSpacing: 1,
    color: colors.ink,
  },
  muted: { fontFamily: fonts.pixel, color: colors.muted },
});
