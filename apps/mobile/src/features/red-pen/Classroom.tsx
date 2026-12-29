import { Image, StyleSheet, View } from "react-native";

import { colors } from "@/theme/theme";

import clock from "../../../assets/brand/red-pen/clock.png";
import windowPicture from "../../../assets/brand/red-pen/window.png";
import { PEN_COLORS } from "./boardLayout";

/** The floorboards' length, in art pixels, a seam included. */
const PLANK = 16;

/** The room behind the board: the clock and the window on its `wall`, and lilac floorboards `floor` points high, with a seam along the middle. A picture only. */
export function Classroom({
  width,
  art,
  floor,
  wall,
  beside = false,
}: {
  width: number;
  art: number;
  floor: number;
  wall: boolean;
  /** Stik stands left of the board (a desktop's): the clock is over him, and the window has the board's other side. */
  beside?: boolean;
}) {
  return (
    <View aria-hidden pointerEvents="none" style={StyleSheet.absoluteFill}>
      {wall && (
        <>
          <Image
            source={clock}
            fadeDuration={0}
            style={[
              styles.part,
              {
                top: (beside ? 8 : 5) * art,
                left: (beside ? 17 : 14) * art,
                width: 16 * art,
                height: 16 * art,
              },
            ]}
          />
          <Image
            source={windowPicture}
            fadeDuration={0}
            style={[
              styles.part,
              {
                top: 4 * art,
                right: (beside ? 5 : 8) * art,
                width: 40 * art,
                height: 32 * art,
              },
            ]}
          />
        </>
      )}
      {floor > 0 && (
        <View style={[styles.floor, { height: floor, borderTopWidth: art }]}>
          {/* Index keys: the seams are fixed while shown. */}
          {Array.from({ length: Math.ceil(width / (PLANK * art)) }, (_, i) => (
            <View
              key={i}
              style={[
                styles.seam,
                {
                  top: 0,
                  bottom: 0,
                  left: ((i + 1) * PLANK - 1) * art,
                  width: art,
                },
              ]}
            />
          ))}
          <View
            style={[
              styles.seam,
              { top: 9 * art, right: 0, left: 0, height: art },
            ]}
          />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  part: { position: "absolute" },
  floor: {
    position: "absolute",
    right: 0,
    bottom: 0,
    left: 0,
    overflow: "hidden",
    backgroundColor: colors.line,
    borderColor: colors.ink,
  },
  seam: { position: "absolute", backgroundColor: PEN_COLORS.seam },
});
