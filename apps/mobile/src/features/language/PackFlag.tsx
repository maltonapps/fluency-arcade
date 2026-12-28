import { FLAG_GRID } from "@fluency-arcade/core/packs/flag";
import type { PackMeta } from "@fluency-arcade/core/packs/types";
import { PixelRatio, View } from "react-native";

import { useWide } from "@/lib/WideScreen";

/**
 * A pack's flag, pixel art on the flag's grid: each rectangle is a block, a
 * later colour painting over an earlier one. `width` is the room it has; the
 * flag takes the widest size whose grid cell is a whole number of screen
 * pixels, so its edges stay crisp. On a desktop it fills the room, as on the
 * website, with each edge on a whole screen pixel, so no two blocks part.
 */
export function PackFlag({
  flag,
  width,
}: {
  flag: PackMeta["flag"];
  width: number;
}) {
  const wide = useWide();
  const scale = PixelRatio.get() * (wide?.s ?? 1);
  const cell = wide
    ? width / FLAG_GRID.width
    : Math.floor((width / FLAG_GRID.width) * scale) / scale;
  const edge = (n: number) =>
    wide ? Math.round(n * cell * scale) / scale : n * cell;

  return (
    <View
      aria-hidden
      style={{
        width: edge(FLAG_GRID.width),
        height: edge(FLAG_GRID.height),
      }}
    >
      {/* Index keys: the list is fixed while shown, drawn in order. */}
      {flag.flatMap(({ fill, rects }, i) =>
        rects.map(([x, y, w, h], j) => (
          <View
            key={`${i}-${j}`}
            style={{
              position: "absolute",
              left: edge(x),
              top: edge(y),
              width: edge(x + w) - edge(x),
              height: edge(y + h) - edge(y),
              backgroundColor: fill,
            }}
          />
        )),
      )}
    </View>
  );
}
