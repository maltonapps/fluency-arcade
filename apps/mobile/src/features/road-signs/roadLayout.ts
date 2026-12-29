/**
 * Road signs' scene in the app (#1452), as the web's `roadSigns.module.css`
 * draws it: its art's size, where its parts stand (in art pixels
 * from the scene's bottom), a sign's ride and its word's size, and how Stik
 * rides. Plain values and functions with no React; loadable by `node --test`.
 */
import { ROAD_SIGNS } from "@fluency-arcade/core/config/roadSigns";
import type { RoadSignsState } from "@fluency-arcade/core/features/road-signs/roadSigns";
import type { Difficulty } from "@fluency-arcade/core/game/types";

import { pickFont } from "../../lib/pickFont.ts";
import { wholePixels } from "../../lib/pixelGrid.ts";
import type { Wide } from "../../lib/wideSize.ts";

/** The web's `--sky` and `--sand`, this scene's own colours. */
export const SKY = "#9fdcf5";
export const SAND = "#ffe08a";

/** The scene is never shorter than this: the road, the sea and Stik at the smallest art, and a sign's board over his head. */
export const SCENE_MIN = 218;

/** Points kept over Stik's head for a sign's board. */
const BOARD_ROOM = 110;

/** The heights things stand at, in art pixels from the scene's bottom. */
export const FROM_BOTTOM = {
  dashes: 19,
  road: 4,
  sand: 34,
  palms: 40,
  sea: 46,
  /** The sign's post on the sand, and its board, clear of Stik's head. */
  sign: 42,
  board: 54,
  rider: 9,
  speedLines: 14,
} as const;

/** The pictures' sizes, in art pixels: Stik's is one of his sheet's 7 cells side by side. */
export const CLOUDS = { width: 192, height: 24 } as const;
export const SEA = { width: 64, height: 20 } as const;
export const PALMS = { width: 96, height: 28 } as const;
export const RIDER = { width: 64, height: 56, cells: 7 } as const;
export const CONE = 12;
/** The dashed centre line's repeat: a dash and a gap as long. */
export const DASHES = 24;

/** The scene's width a sign's board leaves clear each side, its edge and its padding. */
export const SIGN = { margin: 16, border: 4, padX: 14, padY: 4 } as const;

/** The most and the least a sign's word is set at. */
const SIGN_FONT = { most: 38, least: 10 } as const;

/**
 * One art pixel in points: as big as a scene `width` by `height` leaves room
 * for, from 2 to 4, in whole device pixels (`scale` to a point).
 */
export const artSize = ({
  width,
  height,
  scale,
}: {
  width: number;
  height: number;
  scale: number;
}): number =>
  wholePixels(
    Math.min(
      4,
      Math.max(
        2,
        Math.min(width / 100, (height - BOARD_ROOM) / FROM_BOTTOM.board),
      ),
    ),
    scale,
  );

/** How a scene is drawn: one art pixel, whole pixels on a desktop as the website's, and the window's size step, which its sign, card and chip follow. */
export const roadLook = (
  size: { width: number; height: number },
  wide: Wide | null,
  scale: number,
) => ({
  art: artSize({ ...size, scale: wide ? 1 : scale }),
  s: wide?.s ?? 1,
});

/** How many copies of a picture `period` points wide cover a scene with one's width to scroll by. */
export const copiesFor = (width: number, period: number) =>
  Math.ceil(width / period) + 1;

/** Stik's left edge: a third of the way along, two art pixels in at least. */
export const riderLeft = (width: number, art: number) =>
  Math.max(2, Math.round(width / 3 / art) - RIDER.width / 2) * art;

/** The road's dashes pass once in this long at stage 1's sign time, and faster as the sign time shortens. */
const ROAD_MS = 640;

export const roadLoopMs = (signMs: number, difficulty: Difficulty) =>
  Math.round((ROAD_MS * signMs) / ROAD_SIGNS.signMs[difficulty].startMs);

/** How long a sign is on the road, its rides in and out counted, the same at every size of screen: HARD's first (not the `last`) leaves the road empty a moment before its second. */
export const signUpMs = (signMs: number, last: boolean) =>
  2 * ROAD_SIGNS.rideMs + signMs + (last ? 0 : ROAD_SIGNS.betweenMs);

/**
 * A sign's ride, for an Animated clock running 0 to 1 over `ms`: in from the
 * right in two jumps, still for the sign time, then off to the left in two.
 * `across` is its place in scene widths from the middle; `shown` its opacity
 * with Reduce Motion, where it only appears and disappears.
 */
export function signRide(signMs: number) {
  const { rideMs } = ROAD_SIGNS;
  const ms = signUpMs(signMs, true);
  const jumps = [
    0,
    rideMs / 2,
    rideMs,
    rideMs + signMs,
    1.5 * rideMs + signMs,
    ms,
  ];
  const held = (values: readonly number[]) => values.flatMap((v) => [v, v]);

  return {
    ms,
    inputRange: jumps
      .slice(1)
      .flatMap((to, i) => [(jumps[i] ?? 0) / ms, to / ms]),
    across: held([1, 0.5, 0, -0.5, -1]),
    shown: held([0, 0, 1, 0, 0]),
  };
}

/**
 * The type size a sign's word is set at: full, or as small as it must be to
 * stay on one line of a board that leaves the scene's edges clear, and in the
 * `room` over Stik's head.
 */
export const signFont = (
  text: string,
  {
    width,
    room,
    fontScale,
  }: { width: number; room: number; fontScale: number },
): number =>
  // Hard spaces: the word is never broken over two lines.
  pickFont([text.replaceAll(" ", "\u00a0")], {
    // A point more for rounding.
    width: width - 2 * (SIGN.margin + SIGN.border + SIGN.padX) - 1,
    height: Math.min(
      room - 2 * (SIGN.border + SIGN.padY),
      SIGN_FONT.most * fontScale * 1.2,
    ),
    fontScale,
    ...SIGN_FONT,
  });

/** How Stik rides: parked before GO, riding, a wheelie for a right answer, a wobble for a miss, and a wobble to a stop for the miss that ends the run. */
export type Ride = "parked" | "ride" | "wheelie" | "wobble" | "stopped";

export function rideOf({
  phase,
  outcome,
}: {
  phase: RoadSignsState["phase"];
  outcome: Pick<
    NonNullable<RoadSignsState["outcome"]>,
    "loser" | "gameOver"
  > | null;
}): Ride {
  if (phase === "idle" || phase === "countdown") {
    return "parked";
  }

  if (phase !== "resolving" || !outcome) {
    return "ride";
  }

  if (outcome.loser === "rival") {
    return "wheelie";
  }

  return outcome.gameOver ? "stopped" : "wobble";
}

/** The sheet's cells each ride plays: on a loop, or once and `then` another. The once-off ones hold their first with Reduce Motion. */
export const RIDES: Record<
  Ride,
  { cells: readonly number[]; ms: number; then?: "ride" | "parked" }
> = {
  ride: { cells: [0, 1], ms: 320 },
  wheelie: { cells: [2, 3, 3, 2], ms: 650, then: "ride" },
  wobble: { cells: [4, 5, 4, 5], ms: 600, then: "ride" },
  stopped: { cells: [4, 5, 4, 5], ms: 600, then: "parked" },
  parked: { cells: [6], ms: 0 },
};
