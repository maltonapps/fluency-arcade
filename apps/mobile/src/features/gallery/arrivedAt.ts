import { DRAW_MS } from "@fluency-arcade/core/features/gallery/pictureShapes";

/** How many of a picture's `fresh` new pixels have drawn in `elapsed` ms after the gallery opened: one after another over `DRAW_MS`, the first at once, as the web's. */
export const arrivedAt = (fresh: number, elapsed: number): number =>
  Math.min(fresh, Math.floor((fresh * elapsed) / DRAW_MS) + 1);
