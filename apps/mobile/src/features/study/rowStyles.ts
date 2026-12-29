import { StyleSheet } from "react-native";

import { colors } from "@/theme/theme";

import { BOARD_SIZES } from "./boardArt";

/** Every row's box, with a thin line under it. */
export const rowStyles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    minHeight: BOARD_SIZES.row,
    borderBottomWidth: 2,
    borderColor: colors.track,
  },
});
