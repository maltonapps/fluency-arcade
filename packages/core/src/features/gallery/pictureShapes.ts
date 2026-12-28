/**
 * A gallery picture as SVG paths (#1292), a unit a pixel, which each app
 * draws with its own elements: one path a colour, so a full picture is a
 * handful of shapes and not 256.
 */
import type { ShownCell } from "./paintedCells.ts";
import { PAINT, PICTURE_SIZE } from "./pictures.ts";

/** How long the pixels new since the last visit take to draw in, one after another. */
export const DRAW_MS = 1200;

type Place = Pick<ShownCell, "x" | "y">;

const square = ({ x, y }: Place) => `M${String(x)} ${String(y)}h1v1h-1z`;

/** A sketched pixel's darker edge: an eighth of a pixel along its right and its bottom. */
const edge = ({ x, y }: Place) =>
  `M${String(x + 0.875)} ${String(y)}h.125v1h-1v-.125h.875z`;

/** The faint dot in the middle of every cell of the blank canvas. */
export const CANVAS_DOTS = Array.from(
  { length: PICTURE_SIZE * PICTURE_SIZE },
  (_, i) =>
    `M${String((i % PICTURE_SIZE) + 0.4375)} ${String(Math.floor(i / PICTURE_SIZE) + 0.4375)}h.125v.125h-.125z`,
).join("");

export interface PictureShapes {
  /** The sketched pixels, and their darker edges over them; empty with none. */
  pencil: string;
  pencilEdge: string;
  /** The painted pixels, a path a colour. */
  painted: { fill: string; d: string }[];
}

export function pictureShapes(cells: readonly ShownCell[]): PictureShapes {
  const sketched = cells.filter((cell) => cell.state === "sketched");
  const painted = Map.groupBy(
    cells.filter((cell) => cell.state === "painted"),
    (cell) => cell.colour,
  );

  return {
    pencil: sketched.map(square).join(""),
    pencilEdge: sketched.map(edge).join(""),
    painted: [...painted].map(([colour, places]) => ({
      fill: PAINT[colour],
      d: places.map(square).join(""),
    })),
  };
}
