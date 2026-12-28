import { StyleSheet } from "react-native";

import { SLOP_44_ROOM } from "@/lib/tapSlop";
import { colors, fonts } from "@/theme/theme";

/** A name's and a count's line height, as a part of its text's size. */
export const LINE = 1.2;

/** A frame's and the head's parts, which the skeleton shares. */
export const galleryStyles = StyleSheet.create({
  head: { gap: 4 },
  headRow: { flexDirection: "row", alignItems: "baseline", gap: 12 },
  lang: {
    fontFamily: fonts.pixelBold,
    fontSize: 16,
    lineHeight: 18,
    letterSpacing: 3,
    color: colors.board,
  },
  done: {
    fontFamily: fonts.pixel,
    fontSize: 13,
    lineHeight: 16,
    letterSpacing: 1,
    color: colors.line,
  },
  frames: { alignSelf: "center", marginRight: 8 },
  row: { flexDirection: "row" },
  frame: { gap: 8 },
  // The name and the count start where the wood and STUDY's edge do, inside their ink line.
  name: {
    marginLeft: 4,
    fontFamily: fonts.pixelBold,
    letterSpacing: 1,
    color: colors.board,
  },
  line: {
    marginLeft: 4,
    fontFamily: fonts.pixel,
    letterSpacing: 1,
    color: colors.line,
  },
  studyRow: {
    ...SLOP_44_ROOM,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    // At a phone's largest text sizes `+n` goes under STUDY rather than past the frame.
    flexWrap: "wrap",
    columnGap: 4,
  },
  study: { minHeight: 44, paddingHorizontal: 14, paddingVertical: 0 },
  studyLabel: { fontFamily: fonts.pixelBold, fontSize: 14 },
  closeStudy: { paddingHorizontal: 6 },
  closeLabel: { letterSpacing: 1 },
  block: { backgroundColor: colors.squareFaint },
});
