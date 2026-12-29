import { letterEms } from "../../../lib/ems.ts";
import { LEAST_FONT } from "../../../lib/fitStep.ts";
import { pickFont } from "../../../lib/pickFont.ts";
import { BORDER } from "../../../theme/theme.ts";

/** The type size four meanings share at its largest, and the smallest it shrinks to (`pickFont`). */
export const PICK_FONT = { most: 20, least: 9 } as const;

/** How four meanings are set: their type sizes, an option's padding each side (`ChoiceButton`), and how a letter is measured. */
interface PickLook {
  most: number;
  least: number;
  pad: number;
  emsOf?: (grapheme: string) => number;
}

const PHONE_PICK: PickLook = { ...PICK_FONT, pad: 6 };

/** A desktop's, before the window's step: the website's 26, and no smaller than `LEAST_FONT`, where a word too wide breaks. */
export const WIDE_PICK: PickLook = {
  most: 26,
  least: LEAST_FONT,
  pad: 8,
  emsOf: letterEms,
};

/** `ChoiceControls`' `fit` for options `width` by `height` points each: the largest type size at which every one is whole in its button. */
export const choiceFit = (
  options: readonly string[] | undefined,
  {
    width,
    height,
    fontScale,
    look: { most, least, pad, emsOf } = PHONE_PICK,
  }: { width: number; height: number; fontScale: number; look?: PickLook },
) => ({
  height,
  font: pickFont(
    options ?? [],
    {
      width: width - 2 * (pad + BORDER),
      height: height - 2 * BORDER,
      fontScale,
      most,
      least,
    },
    emsOf,
  ),
});
