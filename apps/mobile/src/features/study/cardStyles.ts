import { StyleSheet } from "react-native";

import { BORDER, colors, fonts, pixelShadow, wideShadow } from "@/theme/theme";

import { CARD_SHADOW, WIDE_CARD } from "./Ratings";

/** A desktop card's padding at each side, and the width it leaves its words. */
const WIDE_SIDE = 24;

export const CARD_ROOM = WIDE_CARD - 2 * (WIDE_SIDE + BORDER);

/** A flashcard's front and back, on a phone. */
export const cardStyles = StyleSheet.create({
  stage: { flex: 1, gap: 22, paddingRight: CARD_SHADOW, paddingBottom: 8 },
  card: { flex: 1, padding: 18, backgroundColor: colors.board },
  front: { boxShadow: pixelShadow(CARD_SHADOW) },
  back: { boxShadow: pixelShadow(CARD_SHADOW, colors.player) },
  corners: { flexDirection: "row", justifyContent: "space-between" },
  corner: {
    fontFamily: fonts.pixel,
    fontSize: 11,
    letterSpacing: 2,
    color: colors.muted,
  },
  middle: { alignItems: "center", justifyContent: "center", gap: 10 },
  fill: { flex: 1 },
  // As tall as its text, and at least the card's room.
  scrolled: { flexGrow: 1 },
  prompt: {
    fontSize: 52,
    lineHeight: 64,
    color: colors.ink,
    textAlign: "center",
  },
  promptLong: { fontSize: 32, lineHeight: 40 },
  answer: {
    fontSize: 40,
    lineHeight: 50,
    color: colors.ink,
    textAlign: "center",
  },
  rule: { alignSelf: "stretch", marginHorizontal: 64 },
  meaning: {
    fontSize: 26,
    lineHeight: 34,
    color: colors.ink,
    textAlign: "center",
  },
  others: { fontSize: 17, color: colors.softInk, textAlign: "center" },
  note: {
    fontSize: 15,
    lineHeight: 21,
    color: colors.muted,
    textAlign: "center",
  },
});

/** The desktop sizes over `cardStyles`. */
export const wideCardStyles = StyleSheet.create({
  stage: { gap: 26, alignItems: "center", justifyContent: "center" },
  card: {
    flexGrow: 0,
    flexShrink: 0,
    flexBasis: "auto",
    width: WIDE_CARD,
    paddingVertical: 48,
    paddingHorizontal: WIDE_SIDE,
    borderWidth: BORDER,
    borderColor: colors.ink,
  },
  front: wideShadow(CARD_SHADOW),
  back: wideShadow(CARD_SHADOW, colors.player),
  corners: { position: "absolute", top: 16, left: 18, right: 18 },
  corner: { position: "absolute", top: 16, left: 18, fontSize: 12 },
  cornerText: { fontSize: 12 },
  middle: { flexGrow: 1, gap: 14 },
  prompt: { fontSize: 104, lineHeight: 114.4 },
  promptLong: { fontSize: 56, lineHeight: 61.6 },
  rule: {
    width: "60%",
    borderTopWidth: 3,
    borderStyle: "dashed",
    borderColor: colors.line,
  },
  meaning: { fontSize: 44, lineHeight: 48.4 },
  others: { fontSize: 22, color: colors.muted },
  note: {
    maxWidth: "90%",
    fontSize: 17,
    lineHeight: 23.8,
    color: colors.softInk,
  },
  // Its key after its label.
  flip: {
    flexDirection: "row-reverse",
    alignSelf: "stretch",
    minHeight: 52,
    paddingVertical: 0,
  },
  flipLabel: { fontSize: 18 },
  key: {
    alignItems: "center",
    justifyContent: "center",
    minWidth: 20,
    height: 20,
    paddingHorizontal: 5,
    borderWidth: 2,
    borderColor: colors.ink,
  },
  keyName: {
    fontFamily: fonts.pixel,
    fontSize: 11,
    letterSpacing: 1,
    color: colors.ink,
  },
});
