import { StyleSheet } from "react-native";

import { colors } from "@/theme/theme";

/** The plain blocks where a locked word or figure goes, a smaller one under it (the web's `locked.module.css`). */
export const lockedStyles = StyleSheet.create({
  ghost: {
    maxWidth: "100%",
    height: 12,
    backgroundColor: colors.trackEdge,
    opacity: 0.55,
  },
  ghostSmall: { height: 9, opacity: 0.35 },
});
