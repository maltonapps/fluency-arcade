import { PICTURE_SIZE } from "@fluency-arcade/core/features/gallery/pictures";

import { wholePixels } from "../../lib/pixelGrid.ts";
import { TABLET_WIDTH } from "../../theme/theme.ts";

/** What the screen's margins (16 a side) and the frames' shadows (8) take from its width. */
const SIDES = 40;

/** A picture's border, both sides: 4 of ink and 8 of wood. */
const WOOD = 24;

/** The dialog's own padding and border, both sides. */
const DIALOG_SIDES = 40;

/** A phone narrower than this has no room for the opened picture at 240 (the web's 360px step). */
const NARROW_WIDTH = 360;

/**
 * The web's steps (the `gallery` container queries in `gallery.module.css`),
 * widest first: from `from` of width, how many frames go across, a picture
 * pixel (`cell`), a name's text, and the gaps between the frames.
 */
const STEPS = [
  { from: 1208, columns: 5, cell: 12, text: 16, gap: 32, rowGap: 36 },
  { from: 1000, columns: 5, cell: 10, text: 14, gap: 20, rowGap: 28 },
  { from: 904, columns: 5, cell: 9, text: 13, gap: 16, rowGap: 28 },
  { from: 808, columns: 5, cell: 8, text: 12, gap: 12, rowGap: 28 },
  { from: 740, columns: 5, cell: 7, text: 12, gap: 12, rowGap: 28 },
  { from: 552, columns: 2, cell: 15, text: 17, gap: 24, rowGap: 32 },
  { from: 452, columns: 2, cell: 12, text: 15, gap: 20, rowGap: 24 },
  { from: 316, columns: 2, cell: 8, text: 12, gap: 12, rowGap: 24 },
  { from: 280, columns: 2, cell: 7, text: 12, gap: 8, rowGap: 24 },
] as const;

/** Narrower than every step. */
const LEAST = { columns: 2, cell: 6, text: 11, gap: 8, rowGap: 24 } as const;

/** Up to this size of text a frame is a phone's: STUDY is set closer, so the longest (ESTUDIAR) leaves `+256` its room beside it. */
const CLOSE_TEXT = 12;

/** From this much width the language and the pictures done share a line. */
const HEAD_ROW = 552;

/** The gallery's sizes on a screen `width` points wide with `scale` device pixels a point: the web's, a picture pixel cut to whole device pixels so the art stays sharp. */
export function galleryLayout({
  width,
  scale,
}: {
  width: number;
  scale: number;
}) {
  const room = width - SIDES;
  const step = STEPS.find(({ from }) => room >= from) ?? LEAST;
  const cell = wholePixels(step.cell, scale);

  return {
    columns: step.columns,
    cell,
    frame: PICTURE_SIZE * cell + WOOD,
    text: step.text,
    gap: step.gap,
    rowGap: step.rowGap,
    closeStudy: step.text <= CLOSE_TEXT,
    headRow: room >= HEAD_ROW,
  };
}

export type GalleryLayout = ReturnType<typeof galleryLayout>;

/** A pixel of a picture opened big: 240 across on a phone, 320 on a tablet. */
export const bigCell = ({ width, scale }: { width: number; scale: number }) =>
  wholePixels(
    width >= TABLET_WIDTH ? 20 : width < NARROW_WIDTH ? 13 : 15,
    scale,
  );

/** The dialog as wide as its picture in its border. */
export const dialogWidth = (cell: number) =>
  PICTURE_SIZE * cell + WOOD + DIALOG_SIDES;
