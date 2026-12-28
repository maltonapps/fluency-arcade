import type { ComponentRef, ReactNode, Ref } from "react";
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  type ViewStyle,
} from "react-native";

import { usePlaySound } from "@/features/sound/usePlaySound";
import type { Wide } from "@/lib/wideSize";
import { BORDER, colors, fonts, pixelShadow } from "@/theme/theme";

import { useLevelWide, wideGo, wideLevel } from "./levelStyles";

/** A tile's height and the gap between tiles; CAN YOU READ …? keeps two rows' room from them. */
const TILE_HEIGHT = 176;
const TILE_GAP = 14;

/** The same on a desktop. */
const WIDE_HEIGHT = 190;
const WIDE_GAP = 24;

/** Two rows' height, so CONTINUE sits in the same place under one row as under two. */
export const pairHeight = (wide: Wide | null): ViewStyle => ({
  height: wide ? 2 * WIDE_HEIGHT + WIDE_GAP : 2 * TILE_HEIGHT + TILE_GAP,
});

/** The bars' heights, rising, of which a tile shows the first `bars`. */
const BAR_HEIGHTS = ["18%", "41%", "68%", "100%"] as const;

/**
 * One answer tile of WHERE ARE YOU? or CAN YOU READ …? (board Lv59BPhone),
 * a radio in its step's group: signal bars, the first `lit` dark, then its
 * name and its line. On a desktop, focus picks it, as the website's.
 */
export function AnswerTile({
  ref,
  on,
  bars,
  lit,
  name,
  line,
  onPick,
}: {
  ref?: Ref<ComponentRef<typeof View>>;
  on: boolean;
  bars: number;
  lit: number;
  name: string;
  line: ReactNode;
  onPick: () => void;
}) {
  const playSound = usePlaySound();
  const wide = useLevelWide() !== null;
  const pick = () => {
    playSound("toggle");
    onPick();
  };
  const pickOther = on ? undefined : pick;

  return (
    <Pressable
      ref={ref}
      accessibilityRole="radio"
      aria-checked={on}
      // Tab stops only on the picked one, as on a browser's own radios, so it never picks on its way past.
      tabIndex={wide && !on ? -1 : undefined}
      onFocus={wide ? pickOther : undefined}
      onPress={wide ? pickOther : pick}
      style={({ hovered }) => [
        styles.tile,
        wide && wideStyles.tile,
        wide && hovered && wideStyles.hover,
        on && styles.tileOn,
      ]}
    >
      <View style={[styles.bars, wide && wideStyles.bars]}>
        {BAR_HEIGHTS.slice(0, bars).map((height, n) => (
          <View
            key={height}
            style={[
              styles.bar,
              wide && wideStyles.bar,
              { height },
              n < lit && styles.barOn,
            ]}
          />
        ))}
      </View>
      <Text style={[styles.name, wide && wideStyles.name]}>{name}</Text>
      <Text style={[styles.line, wide && wideStyles.line]}>{line}</Text>
    </Pressable>
  );
}

/** The styles of a step's tiles, two to a row, and of the button under them. */
export function useTileStyles() {
  const wide = useLevelWide();

  return {
    wide,
    tiles: [tileStyles.tiles, wide && wideStyles.tiles],
    go: wide ? wideGo(wide) : tileStyles.go,
    heading: wide && [wideLevel.heading, wideLevel.screenHeading],
  };
}

const tileStyles = StyleSheet.create({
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

const wideStyles = StyleSheet.create({
  tiles: { width: "100%", maxWidth: 760, gap: WIDE_GAP },
  tile: { height: WIDE_HEIGHT, padding: 20 },
  hover: { borderColor: colors.accent },
  bars: { height: 34 },
  bar: { width: 10 },
  name: { fontSize: 17 },
  line: { fontSize: 15, lineHeight: 19.5 },
});
