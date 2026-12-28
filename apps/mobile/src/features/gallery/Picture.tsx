import {
  type PaintedCell,
  shownCells,
} from "@fluency-arcade/core/features/gallery/paintedCells";
import { PICTURE_SIZE } from "@fluency-arcade/core/features/gallery/pictures";
import {
  CANVAS_DOTS,
  pictureShapes,
} from "@fluency-arcade/core/features/gallery/pictureShapes";
import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import Svg, { Path } from "react-native-svg";

import { BORDER, colors } from "@/theme/theme";

/**
 * A topic's picture in its wooden border, gold once `finished` (#1292), as
 * the web's: the blank canvas with its dots, the sketched pixels in pencil
 * and the painted ones in their colours, each `cell` points across.
 * `arrived` is how many of its new pixels have drawn in; the rest show as
 * at the last visit. No cells is the blank canvas. `children` lie over the
 * border (`Sparkle`).
 */
export function Picture({
  cells,
  cell,
  arrived = 0,
  finished = false,
  children,
}: {
  cells: readonly PaintedCell[];
  cell: number;
  arrived?: number;
  finished?: boolean;
  children?: ReactNode;
}) {
  const { pencil, pencilEdge, painted } = pictureShapes(
    shownCells(cells, arrived),
  );
  const size = PICTURE_SIZE * cell;

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.wood, finished && styles.gold]}
    >
      <View style={[styles.canvas, { width: size, height: size }]}>
        {/* As big as its box, which is whole device pixels: a size in points is cut to a pixel less at some densities. */}
        <Svg
          width="100%"
          height="100%"
          viewBox={`0 0 ${String(PICTURE_SIZE)} ${String(PICTURE_SIZE)}`}
        >
          <Path fill={colors.line} d={CANVAS_DOTS} />
          <Path fill={colors.line} d={pencil} />
          <Path fill={colors.trackEdge} d={pencilEdge} />
          {painted.map(({ fill, d }) => (
            <Path key={fill} fill={fill} d={d} />
          ))}
        </Svg>
      </View>
      {children}
    </View>
  );
}

/** A 4pt ink line, 8pt of wood lit from the top left, then the canvas. */
const wood = (light: string, dark: string) =>
  `inset 2px 2px 0 ${light}, inset -2px -2px 0 ${dark}, 6px 6px 0 ${colors.night}`;

const styles = StyleSheet.create({
  wood: {
    alignSelf: "flex-start",
    padding: 8,
    backgroundColor: colors.wood,
    borderWidth: BORDER,
    borderColor: colors.ink,
    boxShadow: wood(colors.woodLight, colors.woodDark),
  },
  gold: {
    backgroundColor: colors.accent,
    boxShadow: wood(colors.accentPale, colors.goldDark),
  },
  canvas: { backgroundColor: colors.board },
});
