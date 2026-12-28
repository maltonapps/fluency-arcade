import { FLAG_GRID } from "@fluency-arcade/core/packs/flag";
import type { PackMeta } from "@fluency-arcade/core/packs/types";
import { PixelRatio, View } from "react-native";

/**
 * A pack's flag, pixel art on the flag's grid: each rectangle is a block, a
 * later colour painting over an earlier one. `width` is the room it has; the
 * flag takes the widest size whose grid cell is a whole number of screen
 * pixels, so its edges stay crisp.
 */
export function PackFlag({
  flag,
  width,
}: {
  flag: PackMeta["flag"];
  width: number;
}) {
  const scale = PixelRatio.get();
  const cell = Math.floor((width / FLAG_GRID.width) * scale) / scale;

  return (
    <View
      aria-hidden
      style={{
        width: FLAG_GRID.width * cell,
        height: FLAG_GRID.height * cell,
      }}
    >
      {/* Index keys: the list is fixed while shown, drawn in order. */}
      {flag.flatMap(({ fill, rects }, i) =>
        rects.map(([x, y, w, h], j) => (
          <View
            key={`${i}-${j}`}
            style={{
              position: "absolute",
              left: x * cell,
              top: y * cell,
              width: w * cell,
              height: h * cell,
              backgroundColor: fill,
            }}
          />
        )),
      )}
    </View>
  );
}
