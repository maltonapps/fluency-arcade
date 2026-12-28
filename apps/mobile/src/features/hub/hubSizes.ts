import { graphemes } from "@fluency-arcade/core/lib/graphemes";

import { ems } from "../../lib/ems.ts";
import type { Wide } from "../../lib/wideSize.ts";

/** The hub's bar, the frame's margins, the legal links and the gaps between them all, before the step. */
const AROUND = 60 + 52 + 20 + 3 * 22;

/** A page is never shorter than this: a shorter window scrolls. */
const MIN_HEIGHT = 560;

/** A half card's border, the gap over its name and the name's line. */
const HALF_REST = 8 + 6 + 29;

/** The pixel font's letter spacing on a card, as a part of its size. */
export const NAME_TRACK = 0.118;

/** The least a row of an upright hub is, with room for its picture: a shorter window scrolls. */
export const MIN_ROW = 112;

/** Left free beside the longest name: one exactly as wide as its card can be cut off by a rounding. */
const ROUNDING = 1;

const clamp = (least: number, value: number, most: number) =>
  Math.max(least, Math.min(value, most));

/** A name's width, as a part of its size: the pixel font's letters are 0.6 wide, and other scripts' are the system font's. */
const nameWidth = (name: string) =>
  graphemes(name).reduce(
    (sum, letter) => sum + Math.max(0.6, ems(letter)) + NAME_TRACK,
    0,
  );

/**
 * The hub's sizes on a desktop, before the window's step: the website's
 * (`.hub` in `nav.module.css`). `strip` is the room Stik's strip will take
 * over the cards. `icon` is how wide a 7-pixel picture is and `name` a
 * name's type size, on a full card and a half one. Pictures shrink with a
 * short window, and every name with the longest of `names`.
 */
export function hubSizes({
  width,
  height,
  wide: { s, inside, upright },
  names,
}: {
  width: number;
  height: number;
  wide: Pick<Wide, "s" | "inside" | "upright">;
  names: readonly string[];
}) {
  const strip = upright ? 87 : width < 1000 ? 176 : 116;
  const room = Math.max(height / s, MIN_HEIGHT) - AROUND - strip - 10;
  const longest = Math.max(...names.map(nameWidth));

  if (upright) {
    // Four rows; DAILY and TRAINING share one, as LESSONS and WORDBOOK do.
    const row = clamp(MIN_ROW, (room - 3 * 30) / 4, 200);
    const padding = clamp(14 / s, (0.1 * height - 88) / s, 22);
    const tall = row - 2 * padding - HALF_REST;

    return {
      strip,
      icon: 72,
      name: 28,
      half: {
        icon: Math.min(72, (tall * 7) / 6),
        name: Math.min(24, ((inside - 10 - 24) / 2 - 52 - ROUNDING) / longest),
        padding,
        gap: 24,
      },
    };
  }

  // A quarter of the hub less its gaps, the padding and the border.
  const card = (inside - 10 - 3 * 30) / 4 - 52;
  const fits = (card - ROUNDING) / longest;
  const padding = clamp(6 / s, (0.1 * height - 48) / s, 20);
  const gap = clamp(14 / s, (0.1 * height - 40) / s, 28);
  const tall = (Math.min(520, room) - gap) / 2 - 2 * padding - HALF_REST;

  return {
    strip,
    icon: Math.min(
      120,
      card * 0.75,
      Math.max(32 / s, (0.88 * height - 437) / s),
    ),
    name: Math.min(27.2, card * 0.17, fits),
    half: {
      icon: Math.min(66, card * 0.4, (tall * 7) / 6),
      name: Math.min(24, card * 0.15, fits),
      padding,
      gap,
    },
  };
}

export type HubSizes = ReturnType<typeof hubSizes>;
