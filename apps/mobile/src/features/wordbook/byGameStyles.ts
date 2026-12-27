import { StyleSheet } from "react-native";

import { colors, fonts } from "@/theme/theme";

/** BY GAME's heading, rows and names, which its locked rows share. */
export const byGameStyles = StyleSheet.create({
  byGame: { borderTopWidth: 3, borderColor: colors.ink },
  head: {
    paddingTop: 8,
    paddingBottom: 2,
    fontFamily: fonts.pixelBold,
    fontSize: 12,
    letterSpacing: 2,
    color: colors.muted,
  },
  game: {
    gap: 6,
    paddingVertical: 10,
    borderBottomWidth: 2,
    borderColor: colors.line,
  },
  top: { flexDirection: "row", alignItems: "center", gap: 16 },
  way: { fontFamily: fonts.words, fontSize: 16, color: colors.ink },
});
