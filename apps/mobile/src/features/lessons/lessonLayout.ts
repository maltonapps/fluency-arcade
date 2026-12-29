import { StyleSheet, type TextStyle, type ViewStyle } from "react-native";

import {
  lessonStyles,
  WIDE_PANEL,
  wideBox,
  wideLesson,
} from "@/features/script/lessonStyles";
import type { Wide } from "@/lib/wideSize";
import { BORDER, colors, fonts, pixelShadow } from "@/theme/theme";

/** A panel's and an answer's shadow, on the right. */
export const SHADOW = 8;

/** A word's row on MEET 5 WORDS at its least: a word and its meaning on a line each. */
export const ROW_HEIGHT = 76;

/** The same on a desktop, and a row's padding at the sides. */
export const WIDE_ROW = { height: 78, padding: 18 };

/** Under this window height a desktop's step starts under the bar and its drill is lower: a phone held sideways. */
export const LOW_WINDOW = 500;

/** The parts a word lesson's steps share, at the web's phone sizes (`lessons.module.css`). */
export const lessonLayout = StyleSheet.create({
  scroll: { flex: 1, marginTop: 6 },
  // Clear of the title strip's shadow.
  body: { flexGrow: 1, gap: 12, paddingTop: 12, paddingBottom: 12 },
  // The heading and PLAY ALL share the row, each on two lines where its text is long.
  head: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    minHeight: 44,
    marginRight: SHADOW,
  },
  heading: {
    flex: 1,
    fontFamily: fonts.pixelBold,
    fontSize: 14,
    letterSpacing: 2,
    color: colors.board,
  },
  list: {
    // Room for the panel's shadow.
    marginRight: SHADOW,
    backgroundColor: colors.board,
    borderWidth: BORDER,
    borderColor: colors.ink,
    boxShadow: pixelShadow(8),
  },
  // The step's buttons, under what scrolls, with room for their shadow.
  foot: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 10,
    paddingTop: 10,
    paddingRight: SHADOW,
    paddingBottom: 4,
  },
  // The drill's card takes the room its answers leave (#1305).
  board: { ...lessonStyles.panel, flexGrow: 1 },
});

/** The desktop sizes over `lessonLayout`. */
export const wideLayout = StyleSheet.create({
  // In the middle of the page, from its top where it is taller.
  body: { gap: 14 },
  middle: { justifyContent: "center" },
  head: { gap: 14, marginRight: 0 },
  heading: { fontSize: 18, letterSpacing: 3 },
  list: { marginRight: 0 },
  board: { ...wideLesson.panel, flexGrow: 0, marginRight: 0 },
  foot: { flexDirection: "row", justifyContent: "center", gap: 14 },
});

/** A step's column on a desktop. */
export const wideColumn = (wide: Wide): { width: number } & ViewStyle => {
  const { width, ...box } = wideBox(wide, WIDE_PANEL);

  return { ...box, width: Number(width), gap: wideLayout.body.gap };
};

/** START's and NEXT LESSON's size on a desktop, the website's yellow button, whose height isn't multiplied by the step. */
export const wideGo = ({
  s,
}: Wide): { button: ViewStyle; label: TextStyle } => ({
  button: {
    minWidth: 150 / s,
    minHeight: 48 / s,
    paddingHorizontal: 20,
    paddingVertical: 0,
  },
  label: { fontSize: 16, letterSpacing: 2 },
});
