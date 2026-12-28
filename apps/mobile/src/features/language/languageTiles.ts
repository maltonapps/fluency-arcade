import type { Wide } from "../../lib/wideSize.ts";

/** Up to this many languages the tiles are at full size; more get smaller ones (boards LangPickC8*). */
const FULL_SIZE = 4;

const FULL = {
  width: 218,
  gap: 22,
  plate: 77,
  plateGap: 8,
  native: 29,
  name: 13.6,
  track: 2.4,
};

const SMALL = {
  width: 160,
  gap: 17.6,
  plate: 49.6,
  plateGap: 4.8,
  native: 19.2,
  name: 10.4,
  track: 1.6,
};

/** The picked tile's shadow. */
export const WIDE_LIFT = 8;

/** Room for the picked tile's shadow. */
const LIFT_ROOM = 10;

/**
 * The flag tiles' sizes for `count` languages on a desktop, before the
 * window's step: the website's (`.tiles` in `nav.module.css`), narrower where
 * the page can't fit them.
 */
export function languageTiles(
  count: number,
  { inside, upright }: Pick<Wide, "inside" | "upright">,
) {
  const many = count > FULL_SIZE;
  const look = many ? SMALL : FULL;
  const across = count === 1 ? 1 : many ? (upright ? 3 : 4) : upright ? 2 : 4;
  const width = Math.min(
    look.width,
    (inside - LIFT_ROOM - (across - 1) * look.gap) / across,
  );

  return {
    ...look,
    across,
    width,
    // The language's own name shrinks to fit a narrow tile.
    native: Math.min(look.native, (width - 8) * 0.17),
    /** The tiles' own width, so a row never wraps early or late. */
    row: across * width + (across - 1) * look.gap + LIFT_ROOM,
  };
}

/** How tall the rows of `count` tiles are, with the room for the picked one's shadow. */
export function tilesHeight(
  count: number,
  { across, width, plate, gap }: LanguageTiles,
) {
  const rows = Math.ceil(count / across);
  // The flag at 3:2 inside the border, the line under it, the plate and the border.
  const tile = ((width - 8) * 2) / 3 + 4 + plate + 8;

  return rows * tile + (rows - 1) * gap + LIFT_ROOM;
}

export type LanguageTiles = ReturnType<typeof languageTiles>;
