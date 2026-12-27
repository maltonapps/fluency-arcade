import type { ReactNode } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { PixelArt } from "@/components/ui/PixelArt";
import { BORDER, colors, fonts, pixelShadow } from "@/theme/theme";

import { CHEVRON_ROWS } from "./HubCard";

/**
 * One of the hub's pair of half-size cards (#1416, round 79, option F): the
 * icon and the chevron on top, the name under them on one line, smaller when
 * the card is too narrow for it. The same colours and press as `HubCard`.
 */
export function HalfHubCard({
  icon,
  name,
  edge,
  onPress,
}: {
  icon: ReactNode;
  name: string;
  edge: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={name}
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        { borderColor: edge, boxShadow: pixelShadow(8, edge) },
        pressed && styles.pressed,
      ]}
    >
      <View style={styles.top}>
        {icon}
        <PixelArt rows={CHEVRON_ROWS} px={4} color={colors.board} />
      </View>
      <Text numberOfLines={1} adjustsFontSizeToFit style={styles.name}>
        {name}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  // An equal share of the pair's row, whatever the names' lengths.
  card: {
    flex: 1,
    justifyContent: "space-between",
    padding: 14,
    backgroundColor: colors.tile,
    borderWidth: BORDER,
  },
  // Pressed in: the card moves onto its shadow.
  pressed: { transform: [{ translateX: 2 }, { translateY: 2 }] },
  top: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
  },
  name: {
    fontFamily: fonts.pixelBold,
    fontSize: 17,
    letterSpacing: 1,
    color: colors.board,
  },
});
