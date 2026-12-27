/** The narrowest phone a layout is made for. */
const LEAST_WIDTH = 320;

/** Under this width a phone has no room for a wide layout. */
const NARROW_WIDTH = 360;

/**
 * How far text may grow with the phone's text size in a row `width` wide
 * whose other parts, `fixed` wide, don't grow (`CappedText`'s `maxScale`):
 * only into the width gained over the narrowest phone, so a row that fits
 * there fits everywhere. Never under 1, so text keeps its own size.
 */
export const textScaleIn = (width: number, fixed: number): number =>
  Math.max(1, (width - fixed) / (LEAST_WIDTH - fixed));

/** Whether a screen is narrow for text drawn `fontScale` times its size: large text leaves a wider phone as little room. */
export const isNarrow = (width: number, fontScale: number): boolean =>
  width / fontScale < NARROW_WIDTH;
