import { StyleSheet, View } from "react-native";

import type { SizeRangeProps } from "./SizeRange";

/** SIZE's slider on a desktop: the browser's own, which its arrow keys move, in the website's look (`web.css`). */
export function SizeRange({
  label,
  text,
  min,
  max,
  value,
  off,
  onSize,
}: SizeRangeProps) {
  return (
    <View style={styles.field}>
      <input
        type="range"
        aria-label={label}
        aria-valuetext={text}
        aria-disabled={off}
        min={min}
        max={max}
        value={value}
        onChange={(e) => {
          if (!off) {
            onSize(e.target.valueAsNumber);
          }
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({ field: { flex: 1 } });
