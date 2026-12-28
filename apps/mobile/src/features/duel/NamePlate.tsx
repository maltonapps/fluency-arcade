import { StyleSheet, Text, View } from "react-native";

import { Zoomed } from "@/components/Zoomed";
import { useWide } from "@/lib/WideScreen";
import { BORDER, colors, fonts } from "@/theme/theme";

import { useBoardStyles } from "./boardStyles";

/** A board narrower than this has no room for the plate between the hearts and the score. */
const SHARES_ROW = 800;

/** The game's name on a dark plate set into the top edge of a desktop's board, as on the website; a phone's board has none. Put it first on the board, before its `Hud`: it lies over that row, or on a strip of its own where the board is narrow. */
export function NamePlate({ name }: { name: string }) {
  const wide = useWide();
  const board = useBoardStyles();

  if (!wide || !board) {
    return null;
  }

  const { s, vw, frame } = wide;
  const strip = (100 * vw - 2 * frame.paddingHorizontal) * s < SHARES_ROW;

  return (
    <Zoomed style={styles.place}>
      <View
        style={[
          styles.plate,
          board.plate,
          // Over the board's edge, which isn't drawn at the step.
          { marginTop: -BORDER / s },
          !strip && styles.over,
        ]}
      >
        <Text
          accessibilityRole="header"
          aria-level={1}
          style={[styles.name, board.plateName]}
        >
          {name}
        </Text>
      </View>
    </Zoomed>
  );
}

const styles = StyleSheet.create({
  place: { zIndex: 1, alignItems: "center" },
  plate: { justifyContent: "center", backgroundColor: colors.ink },
  over: { position: "absolute", top: 0 },
  name: {
    fontFamily: fonts.pixelBold,
    letterSpacing: 2,
    color: colors.board,
  },
});
