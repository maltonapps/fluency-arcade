import type { Label } from "@fluency-arcade/core/features/wordbook/itemLabel";
import { StyleSheet, View } from "react-native";

import { colors } from "@/theme/theme";

/** Each label's colour: its group header and its PROGRESS count (the web's `wordbook.module.css`). */
export const LABEL_COLOR: Record<Label, string> = {
  due: colors.rivalPale,
  learning: colors.accentPale,
  new: colors.track,
  solid: colors.playerPale,
};

const SQUARE = {
  on: colors.ink,
  warn: colors.wrongInk,
  off: colors.white,
} as const;

/** Each label's three squares (board Wb52List): DUE's last square red, NEW's all empty, SOLID's all full. */
const METER: Record<Label, readonly (keyof typeof SQUARE)[]> = {
  due: ["on", "on", "warn"],
  learning: ["on", "on", "off"],
  new: ["off", "off", "off"],
  solid: ["on", "on", "on"],
};

/** A label's three squares, as its group header and its PROGRESS count show them; hidden from screen readers. */
export function LabelMeter({ label, size }: { label: Label; size: number }) {
  return (
    <View aria-hidden style={styles.meter}>
      {METER[label].map((square, i) => (
        <View
          // Fixed while shown: always three squares.
          key={i}
          style={[
            styles.square,
            { width: size, height: size, backgroundColor: SQUARE[square] },
          ]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  meter: { flexDirection: "row", gap: 2 },
  square: { borderWidth: 2, borderColor: colors.ink },
});
