import { StyleSheet } from "react-native";

import { BORDER, colors, fonts, pixelShadow, wideShadow } from "@/theme/theme";

import { NAME_SPACING, WIDE_PADDING, WIDE_SHADOW } from "./wideTiles";

const PADDING = 10;

/** A tile's edges and padding, both sides, and a desktop's. */
export const TILE_BOX = 2 * (BORDER + PADDING);
export const WIDE_BOX = 2 * (BORDER + WIDE_PADDING);

/** The most a tile's text grows with the phone's own text size: more, and a topic's longest word breaks in a 320dp phone's tile. */
export const TILE_TEXT_SCALE = 1.1;

/** The topics screen's tiles, a topic's and the script lesson's: the web's at its phone step (`.tile` in `lessons.module.css`). */
export const tileStyles = StyleSheet.create({
  tile: {
    gap: 8,
    paddingHorizontal: PADDING,
    paddingTop: 10,
    paddingBottom: 8,
    backgroundColor: colors.tile,
    borderWidth: BORDER,
    borderColor: colors.player,
    boxShadow: pixelShadow(6, colors.player),
  },
  // Pressed in: the tile moves onto its shadow.
  pressed: { transform: [{ translateX: 2 }, { translateY: 2 }] },
  name: {
    fontFamily: fonts.pixelBold,
    fontSize: 13,
    lineHeight: 16,
    letterSpacing: 1,
    color: colors.board,
  },
});

/** The desktop sizes over `tileStyles`. */
export const wideTile = StyleSheet.create({
  tile: {
    gap: 12,
    paddingHorizontal: WIDE_PADDING,
    paddingTop: 18,
    paddingBottom: 14,
    ...wideShadow(WIDE_SHADOW, colors.player),
  },
  // So five rows fit an upright tablet.
  upright: { paddingTop: 14, paddingBottom: 12 },
  hover: { backgroundColor: colors.tileHover },
  name: { fontSize: 16, lineHeight: 18.4, letterSpacing: NAME_SPACING },
});
