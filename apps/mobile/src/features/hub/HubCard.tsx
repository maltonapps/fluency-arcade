import type { ReactNode } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { PixelArt } from "@/components/ui/PixelArt";
import { BORDER, colors, fonts, pixelShadow } from "@/theme/theme";

/** A card's 3 × 5 chevron: it opens an area. */
export const CHEVRON_ROWS = ["100", "010", "001", "010", "100"] as const;

/**
 * One of the hub's cards: its icon, its name and the chevron, there in
 * every state so the card never changes shape; no line under the name
 * (Matt, #823). `badge` is a small pixel label over the card's top edge
 * (the daily streak's DAY n), out of the card's layout so nothing moves when
 * it arrives. `light` is ARCADE's white card; the others are dark, edged in
 * `edge`, with a shadow in `shadow` (the edge's colour unless it says
 * otherwise). `dim` greys the name (today's daily is done). Without
 * `onPress` the card opens nothing; `still` is a frame still loading, kept
 * from screen readers. The icon sits at the left of a slot as wide as the
 * widest hub icon, so every card's name starts at the same x (the web's
 * `.cardIcon`, #1117). The name stays on one line, smaller when the row is
 * too narrow for it (S'ENTRAÎNER broke after its ninth letter on a 320dp
 * phone, #1344); the row gives it its width, so the fit is measured right.
 */
export function HubCard({
  icon,
  name,
  badge,
  edge,
  shadow = edge,
  light = false,
  dim = false,
  still = false,
  onPress,
}: {
  icon: ReactNode;
  name: string;
  badge?: string;
  edge: string;
  shadow?: string;
  light?: boolean;
  dim?: boolean;
  still?: boolean;
  onPress?: () => void;
}) {
  const ink = light ? colors.ink : dim ? colors.line : colors.board;
  const box = [
    styles.card,
    light && styles.light,
    { borderColor: edge, boxShadow: pixelShadow(8, shadow) },
  ];
  const label = badge ? `${name}. ${badge}` : name;
  const parts = (
    <>
      <View style={styles.icon}>{icon}</View>
      <Text
        numberOfLines={1}
        adjustsFontSizeToFit
        style={[styles.name, { color: ink }]}
      >
        {name}
      </Text>
      <PixelArt rows={CHEVRON_ROWS} px={4} color={ink} />
      {badge && (
        <Text
          style={[
            styles.badge,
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
        accessibilityLabel={still ? undefined : label}
        accessibilityElementsHidden={still}
        importantForAccessibility={still ? "no-hide-descendants" : "yes"}
        style={box}
      >
        {parts}
      </View>
    );
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [box, pressed && styles.pressed]}
    >
      {parts}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: 18,
    // On a tall phone the menu's cards share the spare height (round 77).
    flexGrow: 1,
    minHeight: 104,
    maxHeight: 140,
    paddingHorizontal: 20,
    paddingVertical: 18,
    backgroundColor: colors.tile,
    borderWidth: BORDER,
  },
  // 7 art columns at 6 px: the story, flame and book icons.
  icon: { width: 42, alignItems: "flex-start", justifyContent: "center" },
  light: { backgroundColor: colors.board },
  // Pressed in: the card moves onto its shadow.
  pressed: { transform: [{ translateX: 2 }, { translateY: 2 }] },
  name: {
    flex: 1,
    fontFamily: fonts.pixelBold,
    fontSize: 22,
    letterSpacing: 4,
  },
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
});
