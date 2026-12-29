import type { ReactNode } from "react";
import {
  Pressable,
  type StyleProp,
  StyleSheet,
  Text,
  View,
  type ViewStyle,
} from "react-native";

import { useWide } from "@/lib/WideScreen";
import { colors, fonts } from "@/theme/theme";

/** What a hub card is, whichever its size. */
export type CardProps = {
  icon: ReactNode;
  name: string;
  /** A small pixel label over the card's top edge (the daily streak's DAY n), out of its layout so nothing moves when it arrives. */
  badge?: string;
  edge: string;
  /** Greys the name: today's is done. */
  dim?: boolean;
  /** A frame still loading, kept from screen readers. */
  still?: boolean;
  /** Without it the card opens nothing. */
  onPress?: () => void;
};

/** A hub card's box: a button that moves onto its shadow when pressed, or a plain box when it opens nothing. */
export function CardShell({
  label,
  badge,
  edge,
  dim = false,
  still = false,
  onPress,
  style,
  hover = colors.tileHover,
  children,
}: Pick<CardProps, "badge" | "edge" | "dim" | "still" | "onPress"> & {
  /** What the card is read out as, before its badge. */
  label: string;
  style: StyleProp<ViewStyle>;
  /** Its colour under a browser's mouse. */
  hover?: string;
  children: ReactNode;
}) {
  const wide = useWide() !== null;
  const read = badge ? `${label}. ${badge}` : label;
  const parts = (
    <>
      {children}
      {badge && (
        <Text
          style={[
            styles.badge,
            wide && styles.wideBadge,
            { borderColor: edge, color: dim ? colors.line : colors.accent },
          ]}
        >
          {badge}
        </Text>
      )}
    </>
  );

  if (!onPress) {
    return (
      <View
        accessible={!still}
        accessibilityLabel={still ? undefined : read}
        aria-hidden={still}
        style={style}
      >
        {parts}
      </View>
    );
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={read}
      onPress={onPress}
      style={({ pressed, hovered }) => [
        style,
        wide && hovered && { backgroundColor: hover },
        pressed && styles.pressed,
      ]}
    >
      {parts}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  // Pressed in: the card moves onto its shadow.
  pressed: { transform: [{ translateX: 2 }, { translateY: 2 }] },
  // The web's DAY n badge: over the card's top edge, near its right corner.
  badge: {
    position: "absolute",
    top: -14,
    right: 14,
    paddingHorizontal: 8,
    paddingVertical: 3,
    fontFamily: fonts.pixelBold,
    fontSize: 12,
    letterSpacing: 2,
    backgroundColor: colors.night,
    borderWidth: 3,
  },
  wideBadge: {
    right: -14,
    zIndex: 1,
    paddingHorizontal: 10,
    paddingVertical: 5,
    fontSize: 14,
  },
});
