import {
  type StyleProp,
  StyleSheet,
  Text,
  View,
  type ViewStyle,
} from "react-native";

import { useKeysShown } from "@/lib/useKeysShown";
import { colors, fonts } from "@/theme/theme";

/** A control's key on a small ink tag, `offset` past the top left of the box it is in (or where its `style` puts it), where keys are shown (`useKeysShown`). */
export function KeyTag({
  name,
  offset,
  style,
}: {
  name: string;
  offset: number;
  style?: StyleProp<ViewStyle>;
}) {
  const keysShown = useKeysShown();

  if (!keysShown) {
    return null;
  }

  return (
    <View
      aria-hidden
      style={[
        styles.tag,
        { top: -offset, left: -offset, pointerEvents: "none" },
        style,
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
