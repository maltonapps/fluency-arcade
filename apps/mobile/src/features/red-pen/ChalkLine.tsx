import { FUSE_SEGMENTS } from "@fluency-arcade/core/config/game";
import { StyleSheet, View } from "react-native";
import { useTranslations } from "use-intl";

import { colors } from "@/theme/theme";

import type { BoardLayout } from "./boardLayout";

/** The time left as a chalk line, rubbed out from the right a fuse segment at a time, red in its last quarter. */
export function ChalkLine({
  lit,
  active,
  layout: { timeHeight, timeInset },
}: {
  lit: number;
  active: boolean;
  layout: BoardLayout;
}) {
  const t = useTranslations();
  const low = active && lit <= FUSE_SEGMENTS / 4;

  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={t("timeLeftAria")}
      accessibilityValue={{ min: 0, max: FUSE_SEGMENTS, now: lit }}
      style={[styles.time, { height: timeHeight, marginLeft: timeInset }]}
    >
      <View
        style={[
          styles.chalkLine,
          { width: `${(lit / FUSE_SEGMENTS) * 100}%` },
          low && styles.chalkLow,
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  time: { justifyContent: "center" },
  chalkLine: { height: 4, backgroundColor: colors.board },
  chalkLow: { backgroundColor: colors.rival },
});
