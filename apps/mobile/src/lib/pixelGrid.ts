/**
 * Where the `i`th edge of a grid of `px`-point art pixels falls, after
 * `round` puts it on the nearest device pixel (the app passes React Native's
 * `PixelRatio.roundToNearestPixel`; taking it as an argument keeps this
 * loadable by `node --test`). Each row or column runs from its edge to the
 * next, so neighbours share an edge: no seam or overlap on a fractional
 * density, and the whole stays within half a device pixel of its size.
 */
export const pixelEdge = (
  i: number,
  px: number,
  round: (points: number) => number,
) => round(i * px);

/** A length of `points` as a whole number of device pixels (`scale` to a point), never more. */
export const wholePixels = (points: number, scale: number) =>
  Math.floor(points * scale) / scale;
