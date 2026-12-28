import { Image, StyleSheet, View } from "react-native";

import { colors } from "@/theme/theme";

import chalk from "../../../assets/brand/red-pen/chalk.png";
import { FRAME, PEN_COLORS } from "./boardLayout";

/** The frame round the slate: ink, wood, and a line of ink. */
export function BoardFrame({ art }: { art: number }) {
  return (
    <View
      pointerEvents="none"
      style={[styles.edge, { borderWidth: FRAME.edge * art }]}
    >
      <View style={[styles.wood, { borderWidth: FRAME.wood * art }]}>
        <View style={[styles.line, { borderWidth: FRAME.line * art }]} />
      </View>
    </View>
  );
}

/** The chalk tray along the board's foot, with a duster and two stubs of chalk on it. */
export function Tray({ art }: { art: number }) {
  const edge = FRAME.edge * art;

  return (
    <View
      pointerEvents="none"
      style={[
        styles.tray,
        {
          right: edge - 3 * art,
          bottom: edge - 4 * art,
          left: edge - 3 * art,
          height: 5 * art,
          borderWidth: art,
        },
      ]}
    >
      <View style={[styles.trayFoot, { height: 1.2 * art }]} />
      <Image
        source={chalk}
        fadeDuration={0}
        style={[
          styles.chalk,
          { right: 8 * art, bottom: 4 * art, width: 36 * art, height: 8 * art },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  edge: { ...StyleSheet.absoluteFill, borderColor: colors.ink },
  wood: { flex: 1, borderColor: PEN_COLORS.wood },
  line: { flex: 1, borderColor: colors.ink },
  tray: {
    position: "absolute",
    justifyContent: "flex-end",
    backgroundColor: PEN_COLORS.wood,
    borderColor: colors.ink,
  },
  trayFoot: { backgroundColor: PEN_COLORS.woodLine },
  chalk: { position: "absolute" },
});
