import { StyleSheet, Text, View } from "react-native";

import { useWide } from "@/lib/WideScreen";
import { colors, fonts } from "@/theme/theme";

/** A control's key on a small ink tag, `offset` past the top left of the box it is in, on a desktop layout with a mouse only: a touch screen has no keys to point at. */
export function KeyTag({ name, offset }: { name: string; offset: number }) {
  const wide = useWide();

  if (!wide || window.matchMedia("(hover: none)").matches) {
    return null;
  }

  return (
    <View
      aria-hidden
      style={[
        styles.tag,
        { top: -offset, left: -offset, pointerEvents: "none" },
      ]}
    >
      <Text style={styles.name}>{name}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  tag: {
    position: "absolute",
    zIndex: 1,
    alignItems: "center",
    justifyContent: "center",
    minWidth: 20,
    height: 20,
    paddingHorizontal: 4,
    backgroundColor: colors.ink,
  },
  name: {
    fontFamily: fonts.pixelBold,
    fontSize: 11,
    lineHeight: 11,
    letterSpacing: 1,
    color: colors.board,
  },
});
