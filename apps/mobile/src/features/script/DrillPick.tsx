import type { ReactNode } from "react";
import {
  Pressable,
  type StyleProp,
  StyleSheet,
  type ViewStyle,
} from "react-native";

import { BORDER, colors, pixelShadow } from "@/theme/theme";

/** How an answer shows once its round is picked: the right one teal, the wrong pick red, the rest faded. */
export type PickMark = "right" | "wrong" | "dim";

/** One of a drill's four answers, two by two under its card; it takes no press once the round is picked (`mark`). */
export function DrillPick({
  mark,
  onPress,
  style,
  children,
}: {
  /** Null until the round is picked. */
  mark: PickMark | null;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      aria-disabled={mark != null}
      disabled={mark != null}
      onPress={onPress}
      style={({ pressed }) => [
        styles.pick,
        style,
        mark && styles[mark],
        pressed && styles.pressed,
      ]}
    >
      {children}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pick: {
    flexGrow: 1,
    flexBasis: "40%",
    alignItems: "center",
    justifyContent: "center",
    minHeight: 64,
    paddingHorizontal: 8,
    backgroundColor: colors.white,
    borderWidth: BORDER,
    borderColor: colors.ink,
    boxShadow: pixelShadow(4, colors.ink),
  },
  right: { backgroundColor: colors.playerPale, borderColor: colors.playerInk },
  wrong: { backgroundColor: colors.wrongPale, borderColor: colors.wrongInk },
  dim: { opacity: 0.45 },
  pressed: { transform: [{ translateX: 2 }, { translateY: 2 }] },
});
