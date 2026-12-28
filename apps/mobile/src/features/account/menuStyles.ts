import { StyleSheet } from "react-native";

import { BORDER, colors, fonts, pixelShadow } from "@/theme/theme";

/** The menu's width on a phone. */
export const MENU_WIDTH = 290;

/** The account menu's box and its rows, shared by its SOUND row and the rest, with the website's desktop look (`account.module.css`). */
export const menuStyles = StyleSheet.create({
  menu: {
    width: MENU_WIDTH,
    gap: 4,
    padding: 14,
    backgroundColor: colors.board,
    borderWidth: BORDER,
    borderColor: colors.ink,
    boxShadow: pixelShadow(8),
  },
  wideMenu: { width: 288, gap: 9.6, padding: 16 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minHeight: 44,
    paddingHorizontal: 8,
  },
  wideRow: {
    minHeight: 41.6,
    paddingHorizontal: 12,
    backgroundColor: colors.white,
    borderWidth: BORDER,
    borderColor: colors.ink,
    boxShadow: pixelShadow(4, colors.ink),
  },
  grow: { flex: 1 },
  rowName: {
    fontFamily: fonts.pixel,
    fontSize: 15,
    letterSpacing: 2,
    color: colors.ink,
  },
  wideRowName: { fontFamily: fonts.pixelBold, fontSize: 13.6 },
  /** A row's value in its own words: LANGUAGE's and I SPEAK's language (the web's `.menuRowValue`). */
  langValue: {
    flexShrink: 1,
    fontFamily: fonts.words,
    fontSize: 15,
    color: colors.muted,
  },
});
