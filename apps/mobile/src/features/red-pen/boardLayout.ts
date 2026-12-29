/**
 * Red pen's classroom in the app (#1453), as the web's `redPen.module.css`
 * lays it out on a phone, an upright tablet and a desktop: the size of its
 * art, where the chalkboard, the wall, the floor and Stik go, and the board's
 * own sizes.
 * Plain values and functions with no React; loadable by `node --test`.
 */
import { wholePixels } from "../../lib/pixelGrid.ts";

/** A phone screen under this height shows the board without Stik and the floor. */
const SHORT_SCREEN = 620;

/** A scene under this height has no room for the wall, and one from `tall` has room for bigger tiles. */
const SCENE = { low: 440, tall: 600 } as const;

/** An upright tablet's scene from this height has wall under the board for Stik, clear of the time. */
const TABLET_CLEAR = 530;

/** A tablet's scene narrower than this keeps a phone's margin and padding, so its two rows of tiles hold every sentence. */
const TABLET_NARROW = 600;

/** A tablet's screen from this height draws its art at three points a pixel. */
const BIG_ART_SCREEN = 700;

/** The most a board takes of a wide scene. */
const BOARD_MAX = 860;

/** Stik's own place left of a desktop's board, in art pixels, and as much right of it for the window. */
const BESIDE = 50;

/** The least room for a row of tiles that holds every sentence in two rows: a window with less beside Stik keeps an upright tablet's arrangement. */
const SENTENCE_ROOM = 480;

/** The frame round the slate (ink, wood, ink), in art pixels. */
export const FRAME = { edge: 2, wood: 3, line: 1 } as const;
/** From the board's outer edge to its padding, in art pixels: the frame and as much slate as its edge (the web's). */
export const INSET = 8;

/** The note's top, under its pin, in art pixels, and its padding and edge. */
export const NOTE = { top: 5, padX: 10, padTop: 8, padBottom: 4, border: 2 };
const NOTE_EDGES = NOTE.padTop + NOTE.padBottom + NOTE.border;

const PHONE = {
  tileHeight: 44,
  tileFont: 20,
  rowGap: 18,
  rows: 3,
  noteFont: 14,
  noteLine: 18,
  pad: 8,
  timeHeight: 30,
  margin: 6,
  /** The most of the slate's width the note takes. */
  noteMax: 1,
};
const TALL_PHONE = { ...PHONE, tileHeight: 52, tileFont: 23, rowGap: 24 };
const TABLET = {
  tileHeight: 56,
  tileFont: 28,
  rowGap: 22,
  rows: 2,
  noteFont: 17,
  noteLine: 21,
  pad: 14,
  timeHeight: 26,
  margin: 16,
  noteMax: 0.7,
};

/** The scene's own colours, the web's (`.screen` in `redPen.module.css`). */
export const PEN_COLORS = {
  slate: "#2f6b4f",
  tile: "#3b7f5f",
  tileEdge: "#24543e",
  wood: "#b5743a",
  woodLine: "#8a5326",
  note: "#fff8dc",
  seam: "#b9a9c4",
} as const;

type Sizes = typeof PHONE;

type ScreenSize = {
  /** The whole screen's height, not only the scene's. */
  screenHeight: number;
  /** Device pixels to a point. */
  scale: number;
  tablet: boolean;
  /** Taller than wide, as every phone and tablet is laid out; a browser's window may not be. */
  upright?: boolean;
};

/** One art pixel in points, in whole device pixels: two points, three on a big tablet. */
const artSize = ({ screenHeight, scale, tablet }: ScreenSize) =>
  wholePixels(tablet && screenHeight >= BIG_ART_SCREEN ? 3 : 2, scale);

/** A desktop window's, `height` its own: the website's. */
export const wideArt = (height: number) =>
  artSize({ screenHeight: height, scale: 1, tablet: true });

const noteHeight = ({ noteLine }: Sizes) => 2 * noteLine + NOTE_EDGES;

const tilesHeight = ({ rows, tileHeight, rowGap }: Sizes) =>
  rows * (tileHeight + rowGap);

/** The least height that holds the note, the rows of tiles and the time. */
const boardMinOf = (sizes: Sizes, art: number) =>
  2 * (INSET * art + sizes.pad) +
  NOTE.top * art +
  noteHeight(sizes) +
  tilesHeight(sizes) +
  sizes.timeHeight;

/** The sizes and the floor of this screen's classroom, before its scene is laid out. */
function roomOf(screen: ScreenSize) {
  const art = artSize(screen);
  const short = !screen.tablet && screen.screenHeight < SHORT_SCREEN;

  return {
    art,
    short,
    floor: short ? 0 : 18 * art,
    // Without a floor, room for the tray that hangs under the board.
    under: (short ? 2 : 18) * art,
    base: screen.tablet ? TABLET : short ? { ...PHONE, timeHeight: 16 } : PHONE,
  };
}

/** The scene is never lower than this: the board and what is under it. A screen with less scrolls. */
export function sceneMin(screen: ScreenSize): number {
  const { art, under, base } = roomOf(screen);

  return boardMinOf(base, art) + under;
}

/** The board's room each side and its padding. A desktop's window gives Stik his own place beside it. */
function sidesOf(
  width: number,
  sizes: Sizes,
  { art, upright = true }: { art: number; upright?: boolean },
) {
  const inside = ({ margin, pad }: { margin: number; pad: number }) =>
    width - 2 * (margin + INSET * art + pad);
  const place = { margin: BESIDE * art, pad: sizes.pad };
  const beside = !upright && inside(place) >= SENTENCE_ROOM;
  const { margin, pad } = beside
    ? place
    : width < TABLET_NARROW
      ? PHONE
      : sizes;

  return { beside, margin: Math.max(margin, (width - BOARD_MAX) / 2), pad };
}

/** Where everything goes in a scene `width` by `height`. */
export function boardLayout({
  width,
  height,
  ...screen
}: ScreenSize & { width: number; height: number }) {
  const { tablet, upright } = screen;
  const { art, short, floor, under, base } = roomOf(screen);
  const sizes = !tablet && !short && height >= SCENE.tall ? TALL_PHONE : base;
  const { beside, margin, pad } = sidesOf(width, sizes, { art, upright });
  const boardMin = boardMinOf(sizes, art);
  const wall = tablet || height >= SCENE.low;
  // A phone's board fills the room between the wall and the floor; a tablet's keeps its height, in the middle or on the floor.
  const spare = height - boardMin;
  const top = tablet
    ? Math.max(0, spare - Math.max(under, spare / 2))
    : wall
      ? 40 * art
      : 0;
  const bottom = tablet ? spare - top : under;
  const clear = short || beside || (tablet && height >= TABLET_CLEAR);

  return {
    ...sizes,
    margin,
    pad,
    art,
    /** The board's edges, from the scene's. */
    top,
    bottom,
    boardMin,
    /** The floor's height; 0 without one. */
    floor,
    /** Whether the wall with its clock and window shows. */
    wall,
    /** Stik stands left of the board, on a desktop. */
    beside,
    stik: !short,
    stikLeft: beside ? 4 * art : 0,
    stikBottom: beside ? floor - 10 * art : 5 * art,
    noteHeight: noteHeight(sizes),
    tilesHeight: tilesHeight(sizes),
    /** The time starts clear of Stik, who stands in front of the board's corner. */
    timeInset: clear ? 0 : 40 * art,
    /** The slate's width inside its padding: a row of tiles' room. */
    roomWidth: width - 2 * (margin + INSET * art + pad),
  };
}

export type BoardLayout = ReturnType<typeof boardLayout>;
