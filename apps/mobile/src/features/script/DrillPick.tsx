import type { ComponentRef, ReactNode, Ref } from "react";
import {
  Pressable,
  type StyleProp,
  StyleSheet,
  Text,
  type View,
  type ViewStyle,
} from "react-native";

import { onePress } from "@/lib/onePress";
import { useKey } from "@/lib/useKey";
import { useWide } from "@/lib/WideScreen";
import { BORDER, colors, fonts, pixelShadow } from "@/theme/theme";

/** How an answer shows once its round is picked: the right one teal, the wrong pick red, the rest faded. */
export type PickMark = "right" | "wrong" | "dim";

/** One of a drill's four answers, two by two under its card; it takes no press once the round is picked (`mark`). On a desktop its `keyNumber` is in its corner, and that key picks it. */
export function DrillPick({
  ref,
  mark,
  label,
  keyNumber,
  onPress,
  style,
  children,
}: {
  ref?: Ref<ComponentRef<typeof View>>;
  /** Null until the round is picked. */
  mark: PickMark | null;
  /** What it is read out as, where it isn't its text. */
  label?: string;
  keyNumber?: number;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}) {
  const keyed = useWide() !== null && keyNumber !== undefined;

  useKey(String(keyNumber), onPress, keyed && mark == null);

  return (
    <Pressable
      ref={ref}
      accessibilityRole="button"
      accessibilityLabel={label}
      aria-disabled={mark != null}
      disabled={mark != null}
      onPress={onePress(onPress)}
      style={({ pressed, hovered }) => [
        styles.pick,
        style,
        keyed && hovered && mark == null && styles.hover,
        mark && styles[mark],
        pressed && styles.pressed,
      ]}
    >
      {keyed && (
        <Text aria-hidden style={styles.key}>
          {keyNumber}
        </Text>
      )}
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
  hover: { backgroundColor: colors.board },
  key: {
    position: "absolute",
    top: 2,
    left: 5,
    fontFamily: fonts.pixel,
    fontSize: 11,
    color: colors.muted,
  },
  right: { backgroundColor: colors.playerPale, borderColor: colors.playerInk },
  wrong: { backgroundColor: colors.wrongPale, borderColor: colors.wrongInk },
  dim: { opacity: 0.45 },
  pressed: { transform: [{ translateX: 2 }, { translateY: 2 }] },
});
