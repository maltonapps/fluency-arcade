import { nameLetters } from "@fluency-arcade/core/features/arcade/nameLetters";

import type { Wide } from "../../lib/wideSize.ts";
import { TABLET_WIDTH } from "../../theme/theme.ts";

/** An ARCADE tile's border and its padding, each side, and the room between tiles: the web's (`arcade.module.css`, at its phone step). */
export const TILE = { border: 3, padding: 8, gap: 10 } as const;

/** The website's desktop tile, before the window's step: its look, four across; an upright tablet has a phone's, three across. */
const DESKTOP_TILE = { border: 4, padding: 10, gap: 16 } as const;

/** Under this much room a desktop tile's longest difficulty doesn't fit beside BEST (the web's). */
const DESKTOP_BESIDE_ROOM = 160;

/** The scenes' size in art pixels. */
const SCENE = { width: 128, height: 72 } as const;

/** `Screen`'s margins, both sides. */
const SIDES = 32;

/** Under this much room the longest difficulty doesn't fit beside BEST in every interface language (the web's). */
const BESIDE_ROOM = 140;

/** Under this much room the longest best doesn't fit on one line with its label in every interface language. */
const BEST_ROOM = 116;

/** The most a tile's text grows with the phone's own text size: more, and the longest difficulty breaks in a 320-point phone's tile. */
export const TILE_TEXT_MAX_SCALE = 1.3;

/** The smallest a game's name shrinks to, and a letter's width as a part of its size. */
const NAME = { min: 11, letter: 0.6 } as const;

/** A name's full size and its letter spacing. */
type NameType = { size: number; track: number };

const PHONE_NAME: NameType = { size: 15, track: 1 };

/** A desktop tile's name. */
const DESKTOP_NAME: NameType = { size: 16, track: 2 };

/**
 * The ARCADE list's sizes on a screen `width` points wide with `scale`
 * device pixels a point (#1331): two tiles across on a phone, three on a
 * tablet, in whole device pixels so a row never wraps early. `art` is the
 * biggest picture inside a tile's `room` whose art pixels are each a whole
 * number of device pixels. `stacked` puts BEST under the difficulty, its
 * number and label on one line if `bestInline`. `fontScale` is how much the
 * tiles' text grows. On a desktop layout (`wide`, whose own room counts in
 * `width`'s place) the picture fills the tile's room, as on the website.
 */
export function tileSizes({
  width,
  scale,
  fontScale: phoneFontScale,
  wide = null,
}: {
  width: number;
  scale: number;
  /** The phone's own text size. */
  fontScale: number;
  wide?: Pick<Wide, "inside" | "upright"> | null;
}) {
  const desktop = wide !== null && !wide.upright;
  const { border, padding, gap } = desktop ? DESKTOP_TILE : TILE;
  const fontScale = Math.min(phoneFontScale, TILE_TEXT_MAX_SCALE);
  const across = desktop ? 4 : wide || width >= TABLET_WIDTH ? 3 : 2;
  // A hair short on a desktop, so rounding never wraps a row's last tile.
  const list = wide ? wide.inside - 0.5 : width - SIDES;
  const share = (list - (across - 1) * gap) / across;
  const tile = Math.floor(share * scale) / scale;
  const room = tile - 2 * (border + padding);
  const px = wide
    ? room / SCENE.width
    : Math.max(1, Math.floor((room * scale) / SCENE.width)) / scale;
  const stacked =
    room < (desktop ? DESKTOP_BESIDE_ROOM : BESIDE_ROOM) * fontScale;

  return {
    /** The website's desktop tile, with its number tag. */
    desktop,
    across,
    gap,
    name: desktop ? DESKTOP_NAME : PHONE_NAME,
    tile,
    room,
    art: { width: SCENE.width * px, height: SCENE.height * px },
    fontScale,
    trackScale: phoneFontScale,
    stacked,
    bestInline: stacked && room >= BEST_ROOM * fontScale,
  };
}

export type TileSizes = ReturnType<typeof tileSizes>;

/**
 * The size a game's name is set at: full, or as small as its longest word
 * needs to stay in one piece in a tile's `room`, never drawn under
 * `NAME.min`. Its letter spacing grows by `trackScale`, the phone's whole
 * text size: React Native on Android doesn't hold it to a text's
 * `maxFontSizeMultiplier`.
 */
export function nameSize(
  name: string,
  {
    room,
    fontScale,
    trackScale,
    name: { size, track },
  }: Pick<TileSizes, "room" | "fontScale" | "trackScale" | "name">,
): number {
  // 2 points short of the room, as the web's, so rounding never breaks it.
  const letter = (room - 2) / nameLetters(name) - track * trackScale;
  const fits = letter / NAME.letter / fontScale;

  return Math.min(size, Math.max(NAME.min / fontScale, fits));
}
