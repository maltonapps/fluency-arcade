import type { ComponentRef, ReactNode, Ref } from "react";
import {
  Pressable,
  type StyleProp,
  StyleSheet,
  type View,
  type ViewStyle,
} from "react-native";

import { langProps } from "@/lib/langProps";
import { useAnswerSizes } from "@/lib/useAnswerSizes";
import { useKey } from "@/lib/useKey";
import { useWide } from "@/lib/WideScreen";
import { colors, pixelShadow } from "@/theme/theme";

/** One tile to place. On a desktop its `keyNumber` places it too, 0 for the tenth. */
export function BankTile({
  ref,
  keyNumber = 0,
  lang,
  live,
  onPress,
  style,
  children,
}: {
  ref: Ref<ComponentRef<typeof View>>;
  keyNumber?: number;
  lang: string;
  live: boolean;
  onPress: () => void;
  style: StyleProp<ViewStyle>;
  children: ReactNode;
}) {
  const { slop } = useAnswerSizes();
  const wide = useWide() !== null;

  useKey(
    String(keyNumber % 10),
    onPress,
    wide && live && keyNumber > 0 && keyNumber <= 10,
  );

  return (
    <Pressable
      ref={ref}
      accessibilityRole="button"
      {...langProps(lang)}
      aria-disabled={!live}
      disabled={!live}
      onPress={onPress}
      hitSlop={slop}
      style={({ pressed, hovered }) => [
        style,
        styles.tile,
        wide && hovered && live && styles.hover,
        pressed && styles.pressed,
      ]}
    >
      {children}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tile: {
    backgroundColor: colors.white,
    boxShadow: pixelShadow(4, colors.ink),
  },
  hover: { backgroundColor: colors.board },
  pressed: { transform: [{ translateX: 2 }, { translateY: 2 }] },
});
