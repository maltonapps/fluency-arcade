import {
  type PaintedCell,
  shownCells,
} from "@fluency-arcade/core/features/gallery/paintedCells";
import { PICTURE_SIZE } from "@fluency-arcade/core/features/gallery/pictures";
import {
  CANVAS_DOTS,
  DRAW_MS,
  type PictureShapes,
  pictureShapes,
} from "@fluency-arcade/core/features/gallery/pictureShapes";

import g from "./gallery.module.css";

function Shapes({ shapes }: { shapes: PictureShapes }) {
  return (
    <>
      {shapes.pencil && (
        <>
          <path className={g.pencil} d={shapes.pencil} />
          <path className={g.pencilEdge} d={shapes.pencilEdge} />
        </>
      )}
      {shapes.painted.map(({ fill, d }) => (
        <path key={fill} fill={fill} d={d} />
      ))}
    </>
  );
}

/**
 * A topic's picture (#1292) as one SVG, a unit a pixel: the blank canvas
 * with its dots, the sketched pixels in pencil over it and the painted ones
 * in their colours. A pixel new since the last visit (`newAt`) shows as it
 * was then until its step, and they arrive one at a time; with reduced
 * motion all are there at once. No cells is the blank canvas.
 */
export function Picture({ cells }: { cells: readonly PaintedCell[] }) {
  const fresh = cells.filter((cell) => cell.newAt !== null);

  return (
    <svg
      viewBox={`0 0 ${String(PICTURE_SIZE)} ${String(PICTURE_SIZE)}`}
      className={g.picture}
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      <path className={g.dot} d={CANVAS_DOTS} />
      <Shapes shapes={pictureShapes(shownCells(cells, 0))} />
      {fresh.map((cell) => (
        <g
          key={`${String(cell.x)},${String(cell.y)}`}
          className={g.fresh}
          style={{
            animationDelay: `${String(Math.round(((cell.newAt ?? 0) * DRAW_MS) / fresh.length))}ms`,
          }}
        >
          <Shapes shapes={pictureShapes([cell])} />
        </g>
      ))}
    </svg>
  );
}
