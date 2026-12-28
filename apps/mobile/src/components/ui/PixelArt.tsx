import { PixelRatio, View } from "react-native";

import { pixelEdge } from "@/lib/pixelGrid";

/**
 * A small piece of pixel art: one string per row, `1` for a filled pixel,
 * each pixel `px` points square. Decorative; whatever it means is said by a
 * label beside or around it. Its rows and columns are laid on whole device
 * pixels (`pixelEdge`), so they meet with no seam on a fractional density.
 */
export function PixelArt({
  rows,
  px,
  color,
}: {
  rows: readonly string[];
  px: number;
  color: string;
}) {
  const edge = (i: number) =>
    pixelEdge(i, px, (points) => PixelRatio.roundToNearestPixel(points));

  return (
    <View
      aria-hidden
      style={{
        width: edge(rows.at(0)?.length ?? 0),
        height: edge(rows.length),
      }}
    >
      {/* Index keys: the art is fixed while shown. Each run of filled pixels in a row is one block. */}
      {rows.flatMap((row, y) =>
        [...row.matchAll(/1+/g)].map((run) => (
          <View
            key={`${y}-${run.index}`}
            style={{
              position: "absolute",
              left: edge(run.index),
              top: edge(y),
              width: edge(run.index + run[0].length) - edge(run.index),
              height: edge(y + 1) - edge(y),
              backgroundColor: color,
            }}
          />
        )),
      )}
    </View>
  );
}
