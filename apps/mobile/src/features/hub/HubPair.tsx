import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";

/** Two of the hub's half-size cards side by side (#1416, round 79). The row shares the spare height as the cards over it do (`HubCard`). */
export function HubPair({ children }: { children: ReactNode }) {
  return <View style={styles.pair}>{children}</View>;
}

const styles = StyleSheet.create({
  pair: {
    flexDirection: "row",
    flexGrow: 1,
    gap: 20,
    minHeight: 104,
    maxHeight: 140,
  },
});
