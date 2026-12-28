import { StyleSheet, Text, View } from "react-native";

import { colors, fonts } from "@/theme/theme";

/** The number key that opens a tile, on its corner. */
export function TileKey({
  number,
  hovered,
}: {
  number: number;
  hovered: boolean;
}) {
  return (
    <View aria-hidden style={[styles.key, hovered && styles.keyHover]}>
      <Text style={[styles.keyName, hovered && styles.keyNameHover]}>
        {number}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  key: {
    position: "absolute",
    top: -18,
    left: -18,
    zIndex: 1,
    alignItems: "center",
    justifyContent: "center",
    width: 30,
    height: 30,
    backgroundColor: colors.night,
    borderWidth: 3,
    borderColor: colors.tileEdge,
  },
  keyHover: { borderColor: colors.accent },
  keyName: { fontFamily: fonts.pixelBold, fontSize: 14, color: colors.line },
  keyNameHover: { color: colors.accent },
});
