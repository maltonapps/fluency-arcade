import { pickFont } from "../../../lib/pickFont.ts";
import { BORDER } from "../../../theme/theme.ts";

/** The type size four meanings share at its largest, and the smallest it shrinks to (`pickFont`). */
export const PICK_FONT = { most: 20, least: 9 } as const;

/** An option's padding each side (`ChoiceButton`). */
const PAD = 6;

/** `ChoiceControls`' `fit` for options `width` by `height` points each: the largest type size at which every one is whole in its button. */
export const choiceFit = (
  options: readonly string[] | undefined,
  {
    width,
    height,
    fontScale,
  }: { width: number; height: number; fontScale: number },
) => ({
  height,
  font: pickFont(options ?? [], {
    width: width - 2 * (PAD + BORDER),
    height: height - 2 * BORDER,
    fontScale,
    ...PICK_FONT,
  }),
});
