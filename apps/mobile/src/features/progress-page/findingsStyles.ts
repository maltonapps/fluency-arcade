import { StyleSheet } from "react-native";

import { colors, fonts, pixelShadow } from "@/theme/theme";

/** A trouble word's row: its four lines (`TroubleWords`), the gaps between them, its padding and its rule. */
const TROUBLE_ROW = 22 + 17 + 16 + 14 + 3 * 3 + 2 * 8 + 2;

/**
 * TROUBLE WORDS' and WEAK SPOTS' parts that keep one size in every state
 * and while they load, shared by the cards and their skeleton so nothing
 * jumps when they arrive.
 */
export const findingsStyles = StyleSheet.create({
  part: { gap: 6 },
  troubleBox: {
    backgroundColor: colors.white,
    borderWidth: 3,
    borderColor: colors.ink,
  },
  // Each line under the last; a long one wraps and the row grows.
  troubleRow: {
    gap: 3,
    minHeight: TROUBLE_ROW,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderBottomWidth: 2,
    borderColor: colors.track,
  },
  // The last row sits on the box's own border.
  lastRow: { borderBottomWidth: 0 },
  // WEAKEST TOPIC and TRIPS YOU UP: the name and its SOLID words beside PLAY, as tall as a two-line name.
  weakRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    minHeight: 60,
  },
  // TRIPS YOU UP's and RIGHT BUT SLOW's rows: two lines of name and two of
  // figures (or one and three), as the longest in every interface language
  // take on a 320dp phone.
  longRow: { minHeight: 2 * 20 + 4 + 2 * 15 },
  // MIXED UP's row: room for three lines of the two words, as the web's
  // phone row keeps (`.pairRow`), and its figure line; a longer pair grows it.
  pairRow: { minHeight: 3 * 20 + 4 + 15 },
  weakTopic: { flexShrink: 1, gap: 4, minWidth: 0 },
  // Set close, as on the web's phones: up to two lines, which the row keeps room for, so a long name fits on a 320dp phone.
  weakName: {
    fontFamily: fonts.pixelBold,
    fontSize: 16,
    lineHeight: 20,
    color: colors.ink,
  },
  weakSolid: {
    fontFamily: fonts.pixel,
    fontSize: 12,
    lineHeight: 15,
    color: colors.muted,
  },
  // STUDY and PLAY: 44 high, close at the sides so the name beside keeps its room on a 320dp phone, white with an ink edge and shadow as ALL PROGRESS is (round 77).
  action: {
    alignSelf: "flex-start",
    height: 44,
    paddingHorizontal: 14,
    paddingVertical: 0,
    backgroundColor: colors.board,
    boxShadow: pixelShadow(4, colors.ink),
  },
  actionLabel: { fontSize: 16 },
});
