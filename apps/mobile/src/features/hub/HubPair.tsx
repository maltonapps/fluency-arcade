import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";

import { useHubSizes } from "./useHubSizes";

/** Two of the hub's half-size cards side by side (#1416, round 79). The row shares the spare height as the cards over it do (`HubCard`). On a desktop they are one over the other, a column of the hub. */
export function HubPair({ children }: { children: ReactNode }) {
  const sizes = useHubSizes();

  return (
    <View
      style={
        sizes
          ? [styles.wide, sizes.rows && styles.wideRow, { gap: sizes.half.gap }]
          : styles.pair
      }
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  wide: { flex: 1 },
  wideRow: { flexDirection: "row", maxHeight: 200 },
  pair: {
    flexDirection: "row",
    flexGrow: 1,
    gap: 20,
    minHeight: 104,
    maxHeight: 140,
  },
});
