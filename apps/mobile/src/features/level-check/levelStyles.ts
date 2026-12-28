import { wordLetters } from "@fluency-arcade/core/features/level-check/wordLetters";
import { StyleSheet, useWindowDimensions, type ViewStyle } from "react-native";

import { useWide } from "@/lib/WideScreen";
import { pageRoom, type Wide } from "@/lib/wideSize";
import { BORDER, colors, fonts, pixelShadow } from "@/theme/theme";

/** Under this width the website keeps a phone's sizes for these pages (`level.module.css`). */
const DESKTOP_SIZES = 720;

/** Room around a page's scrolled part for the focus corners and shadows at its edges, which scrolling would cut. */
const EDGE = 16;

/** The desktop sizes for the level check and the script lesson; null where they keep a phone's, in a window up to 720 wide too. */
export function useLevelWide(): Wide | null {
  const { width } = useWindowDimensions();
  const wide = useWide();

  return width < DESKTOP_SIZES ? null : wide;
}

/** The step's main button at the website's size, whose height isn't multiplied by the step. */
export const wideGo = ({ s }: Wide): ViewStyle => ({
  alignSelf: "center",
  minHeight: 52 / s,
  marginRight: 0,
  paddingVertical: 0,
});

/** The parts every step of the level check shares, at the web's phone sizes (`level.module.css`), then its desktop ones. */
export const levelStyles = StyleSheet.create({
  // A step's scrolled column.
  main: { gap: 14, paddingTop: 22, paddingBottom: 16 },
  // On any desktop frame, which has its own margins.
  wideScroll: { marginHorizontal: -EDGE, marginVertical: -EDGE },
  wideMain: { padding: EDGE },
  heading: {
    fontFamily: fonts.pixelBold,
    fontSize: 15,
    letterSpacing: 3,
    color: colors.ink,
  },
  // A heading on the dark grid, above the step.
  screenHeading: { color: colors.board, textAlign: "center" },
  // A step's light panel, with room on the right for its shadow.
  panel: {
    gap: 12,
    padding: 16,
    marginRight: 8,
    backgroundColor: colors.board,
    borderWidth: BORDER,
    borderColor: colors.ink,
    boxShadow: pixelShadow(8),
  },
  // A result's panel, on an accent edge.
  resultPanel: {
    gap: 16,
    borderColor: colors.accent,
    boxShadow: pixelShadow(8, colors.accent),
  },
  panelHead: {
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "space-between",
    gap: 12,
  },
  line: {
    fontFamily: fonts.words,
    fontSize: 16,
    lineHeight: 22,
    color: colors.softInk,
  },
  go: { minHeight: 52, paddingHorizontal: 24 },
  goLabel: { fontSize: 18 },
});

/** A band's panel at its widest, and its padding at the sides. */
const PANEL = { maxWidth: 900, paddingHorizontal: 28 };

/** The desktop sizes over `levelStyles`. */
export const wideLevel = StyleSheet.create({
  main: {
    flexGrow: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 20,
  },
  heading: { fontSize: 18 },
  screenHeading: { alignSelf: "stretch" },
  panel: { ...PANEL, width: "100%", gap: 14, paddingVertical: 24 },
  resultPanel: { maxWidth: 680, gap: 16 },
  // At the start of its panel's column.
  goStart: { alignSelf: "flex-start" },
});

/** A desktop tile's type, in one of `columns` in the panel, `room` of its width not the word's: a word too long for its tile shrinks to fit it, as the website's (`.bandTile` in `level.module.css`, #1447). */
export function wideFont(
  text: string,
  wide: Wide,
  tile: { columns: number; gap: number; room: number; largest: number },
) {
  const panel = Math.min(pageRoom(wide), PANEL.maxWidth);
  const grid = panel - 2 * (PANEL.paddingHorizontal + BORDER);
  const width = (grid - (tile.columns - 1) * tile.gap) / tile.columns;

  return Math.min(
    tile.largest,
    (width - tile.room) / (wordLetters(text) * 0.53),
  );
}
