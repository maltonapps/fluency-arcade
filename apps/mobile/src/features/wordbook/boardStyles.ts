import { StyleSheet } from "react-native";

import { BORDER, colors, fonts, pixelShadow } from "@/theme/theme";

/** PROGRESS's white board on the grid, its heading row, its text and its captions, which WEAK SPOTS shares (board Wb52, app). */
export const boardStyles = StyleSheet.create({
  board: {
    gap: 12,
    marginRight: 8,
    padding: 16,
    backgroundColor: colors.board,
    borderWidth: BORDER,
    borderColor: colors.ink,
    boxShadow: pixelShadow(8),
  },
  head: { flexDirection: "row", alignItems: "baseline", gap: 12 },
  title: {
    fontFamily: fonts.pixelBold,
    fontSize: 15,
    letterSpacing: 3,
    color: colors.ink,
  },
  since: {
    flexShrink: 1,
    marginLeft: "auto",
    fontFamily: fonts.pixel,
    fontSize: 13,
    letterSpacing: 1,
    color: colors.muted,
    textAlign: "right",
  },
  caption: {
    fontFamily: fonts.pixel,
    fontSize: 12,
    letterSpacing: 2,
    color: colors.muted,
  },
  text: {
    fontFamily: fonts.words,
    fontSize: 16,
    lineHeight: 22,
    color: colors.ink,
  },
});
