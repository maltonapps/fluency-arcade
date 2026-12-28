import type { ReactNode } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { usePlaySound } from "@/features/sound/usePlaySound";
import { BORDER, colors, fonts, pixelShadow } from "@/theme/theme";

/** A tile's height and the gap between tiles; CAN YOU READ …? keeps two rows' room from them. */
export const TILE_HEIGHT = 176;
export const TILE_GAP = 14;

/** The bars' heights, rising, of which a tile shows the first `bars`. */
const BAR_HEIGHTS = ["18%", "41%", "68%", "100%"] as const;

/**
 * One answer tile of WHERE ARE YOU? or CAN YOU READ …? (board Lv59BPhone),
 * a radio in its step's group: signal bars, the first `lit` dark, then its
 * name and its line.
 */
export function AnswerTile({
  on,
  bars,
  lit,
  name,
  line,
  onPick,
}: {
  on: boolean;
  bars: number;
  lit: number;
  name: string;
  line: ReactNode;
  onPick: () => void;
}) {
  const playSound = usePlaySound();

  return (
    <Pressable
      accessibilityRole="radio"
      aria-checked={on}
      onPress={() => {
        playSound("toggle");
        onPick();
      }}
      style={[styles.tile, on && styles.tileOn]}
    >
      <View style={styles.bars}>
        {BAR_HEIGHTS.slice(0, bars).map((height, n) => (
          <View
            key={height}
            style={[styles.bar, { height }, n < lit && styles.barOn]}
          />
        ))}
      </View>
      <Text style={styles.name}>{name}</Text>
      <Text style={styles.line}>{line}</Text>
    </Pressable>
  );
}

/** A step's tiles, two to a row. */
export const tileStyles = StyleSheet.create({
  tiles: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignContent: "flex-start",
    gap: TILE_GAP,
    // Room for the right column's shadow.
    paddingRight: 8,
  },
  go: { alignSelf: "stretch", marginRight: 8 },
});

const styles = StyleSheet.create({
  tile: {
    // Two to a row: half the row, less half the gap.
    width: "47.5%",
    flexGrow: 1,
    height: TILE_HEIGHT,
    justifyContent: "flex-end",
    gap: 6,
    padding: 14,
    backgroundColor: colors.board,
    borderWidth: BORDER,
    borderColor: colors.ink,
    boxShadow: pixelShadow(8),
  },
  tileOn: {
    borderColor: colors.accent,
    boxShadow: pixelShadow(8, colors.accent),
  },
  bars: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 4,
    height: 26,
    marginBottom: "auto",
  },
  bar: { width: 7, backgroundColor: colors.line },
  barOn: { backgroundColor: colors.ink },
  name: {
    fontFamily: fonts.pixelBold,
    fontSize: 15,
    letterSpacing: 2,
    color: colors.ink,
  },
  line: {
    fontFamily: fonts.words,
    fontSize: 14,
    lineHeight: 18,
    color: colors.softInk,
  },
});
