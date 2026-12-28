import { useState } from "react";
import {
  PixelRatio,
  StyleSheet,
  useWindowDimensions,
  View,
} from "react-native";

import { wholePixels } from "@/lib/pixelGrid";
import { useTablet } from "@/lib/useTablet";
import { BORDER, colors } from "@/theme/theme";

import { Classroom } from "./Classroom";
import { StikAndPen } from "./Teacher";

/** Game over's strip over the result: the classroom without its board, Stik wincing in the middle with his pen. */
export function RedPenStrip() {
  const tablet = useTablet();
  const { width: screen } = useWindowDimensions();
  // Drawn from the first frame at the screen's width, then its own.
  const [width, setWidth] = useState(screen);
  const art = wholePixels(tablet ? 3 : 2, PixelRatio.get());

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      style={[styles.strip, { height: tablet ? 192 : 128 }]}
    >
      <Classroom width={width} art={art} floor={18 * art} wall />
      <View
        pointerEvents="none"
        style={[styles.teacher, { bottom: 5 * art, marginLeft: -22 * art }]}
      >
        <StikAndPen pose="miss" art={art} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  strip: {
    overflow: "hidden",
    backgroundColor: colors.accentPale,
    borderTopWidth: BORDER,
    borderColor: colors.ink,
  },
  teacher: { position: "absolute", left: "50%" },
});
