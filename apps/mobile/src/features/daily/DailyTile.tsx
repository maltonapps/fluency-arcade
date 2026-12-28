import { useState } from "react";
import { StyleSheet, View, type ViewStyle } from "react-native";

import { PixelArt } from "@/components/ui/PixelArt";
import { colors, pixelShadow } from "@/theme/theme";

/** The web tile's pixel tick (8 × 8) and cross (7 × 7). */
const TICK = [
  "00000000",
  "00000011",
  "00000110",
  "11001100",
  "01111000",
  "00110000",
  "00000000",
  "00000000",
] as const;
const CROSS = [
  "1100011",
  "0110110",
  "0011100",
  "0001000",
  "0011100",
  "0110110",
  "1100011",
] as const;

const EDGE = 3;
/** The mark's share of the tile (`dailyDone.module.css` `.tile svg`). */
const MARK = 0.55;

/**
 * One of DAILY DONE's scoreboard tiles (round 69, Dd69FinalPhone): a teal
 * tile with a pixel tick for an item right, a red one with a cross for a
 * miss, its mark 55% of the tile as on the web, in whole points per art
 * pixel (the tiles share the row's width, so it is measured). Drawn for its
 * look only; the count beside it is what's read.
 */
export function DailyTile({
  right,
  style,
}: {
  right: boolean;
  style?: ViewStyle;
}) {
  const [px, setPx] = useState(0);
  const mark = right ? TICK : CROSS;

  return (
    <View
      aria-hidden
      onLayout={({ nativeEvent }) =>
        setPx(
          Math.max(
            1,
            Math.round(
              ((nativeEvent.layout.width - 2 * EDGE) * MARK) / mark.length,
            ),
          ),
        )
      }
      style={[styles.tile, right ? styles.right : styles.missed, style]}
    >
      {px > 0 && <PixelArt rows={mark} px={px} color={colors.board} />}
    </View>
  );
}

const styles = StyleSheet.create({
  tile: {
    alignItems: "center",
    justifyContent: "center",
    borderWidth: EDGE,
    borderColor: colors.ink,
    boxShadow: pixelShadow(3, colors.ink),
  },
  right: { backgroundColor: colors.player },
  missed: { backgroundColor: colors.rival },
});
