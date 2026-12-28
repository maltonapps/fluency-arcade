import { StyleSheet, type ViewStyle } from "react-native";

import { pageRoom, type Wide } from "@/lib/wideSize";
import { BORDER, colors, fonts, pixelShadow } from "@/theme/theme";

/** The screen's margins on both sides (`Screen`'s), which a row of tiles fits between. */
export const SCREEN_SIDES = 32;

/** The light panel's padding at the sides. */
export const PANEL_PAD = 14;

/** Room for a part's shadow. */
const SHADOW = 8;

/** A desktop part's box: `most` wide, or the page's width less its shadow, in the middle. */
export const wideBox = (wide: Wide, most: number): ViewStyle => ({
  alignSelf: "center",
  width: Math.min(most, pageRoom(wide) - SHADOW),
  marginRight: 0,
});

/** The parts the lesson's steps share, at the web's phone sizes (`script.module.css`). */
export const lessonStyles = StyleSheet.create({
  heading: {
    fontFamily: fonts.pixelBold,
    fontSize: 15,
    letterSpacing: 3,
    color: colors.board,
    textAlign: "center",
  },
  practise: { minHeight: 52, paddingHorizontal: 24 },
  practiseLabel: { fontSize: 18 },
  // The drill's and the end's light panel, with room on the right for its shadow.
  panel: {
    alignSelf: "stretch",
    alignItems: "center",
    gap: 16,
    marginRight: 8,
    paddingVertical: 18,
    paddingHorizontal: PANEL_PAD,
    backgroundColor: colors.board,
    borderWidth: BORDER,
    borderColor: colors.ink,
    boxShadow: pixelShadow(8),
  },
});

/** The desktop sizes over `lessonStyles`. */
export const wideLesson = StyleSheet.create({
  heading: { fontSize: 18 },
  panel: { paddingVertical: 22, paddingHorizontal: 26 },
});

/** The light panel at its widest on a desktop, and the chart strip. */
export const WIDE_PANEL = 860;
