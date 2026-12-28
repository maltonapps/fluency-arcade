import { lookOf } from "@fluency-arcade/core/features/wordbook/gameLooks";
import type { CSSProperties } from "react";

import s from "./wordStatsPage.module.css";

/** The games' colours (round 72 v2's four, then two more), in the page's order of games. */
const COLOURS = [s.look0, s.look1, s.look2, s.look3, s.look4, s.look5];

/** The games' markers, in the same order: round 72 v2's four, then a down triangle and a hexagon. */
const SHAPES = [
  <circle key="circle" cx="8" cy="8" r="6" />,
  <rect key="square" x="2" y="2" width="12" height="12" />,
  <polygon key="diamond" points="8,0.5 15.5,8 8,15.5 0.5,8" />,
  <polygon key="triangle" points="8,1 15,14 1,14" />,
  <polygon key="down" points="1,2 15,2 8,15" />,
  <polygon
    key="hexagon"
    points="4.5,1.5 11.5,1.5 15,8 11.5,14.5 4.5,14.5 1,8"
  />,
];

/** The class that sets a game's colour (`--game`) for its line, marker and chip. */
export const gameClass = (look: number) =>
  COLOURS.at(lookOf(look).colour) ?? "";

/** A game's marker: white on its lines, filled on its chip. */
export function GameMarker({
  look,
  className,
  style,
}: {
  look: number;
  className: string;
  style?: CSSProperties;
}) {
  return (
    <svg
      viewBox="0 0 16 16"
      className={`${className} ${gameClass(look)}`}
      style={style}
      aria-hidden="true"
    >
      {SHAPES.at(lookOf(look).shape)}
    </svg>
  );
}

/** A miss: a small pixel ✕. */
const CROSS =
  "M0 0h1v1h-1zM4 0h1v1h-1zM1 1h1v1h-1zM3 1h1v1h-1zM2 2h1v1h-1zM1 3h1v1h-1zM3 3h1v1h-1zM0 4h1v1h-1zM4 4h1v1h-1z";

/** A miss: a small pixel ✕ under a speed lanes chart and in its key. */
export function MissCross() {
  return (
    <svg
      viewBox="0 0 5 5"
      shapeRendering="crispEdges"
      className={s.cross}
      aria-hidden="true"
    >
      <path fill="currentColor" d={CROSS} />
    </svg>
  );
}
