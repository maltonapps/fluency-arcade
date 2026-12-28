/**
 * How large Avalanche run's scene draws its art and where Stik sits in it:
 * a phone's, or on a desktop the website's (`avalanche.module.css`). Plain
 * values with no React; loadable by `node --test`.
 */
import { ART } from "../../../lib/pixelSteps.ts";

export interface SceneArt {
  /** One art pixel, in whole points, so the sprites stay sharp. */
  art: number;
  /** Where Stik sits, in art pixels from the scene's left. */
  stikX: number;
  /** How far back the wave's front is from Stik at a full lead. */
  waveRange: number;
}

export const PHONE_ART: SceneArt = { art: ART, stikX: 70, waveRange: 76 };

/** The art pixels that must stay in view: Stik, the wave behind him and room ahead; and the sheets' height. */
const SPAN = { width: 240, height: 120 };

/** The desktop scene's art at the window's size step `s`, once the scene is measured at `width` by `height`. */
export function wideArt(
  s: number,
  { width, height }: { width: number; height: number },
): SceneArt {
  const across = Math.floor(width / SPAN.width);
  const least = Math.min(Math.floor(4 * s), across);
  const filling = Math.min(Math.floor(height / SPAN.height), across);

  return {
    art: Math.max(PHONE_ART.art, least, filling),
    stikX: 120,
    waveRange: 118,
  };
}

/** The wave's left edge for Stik's `lead` (0 to 1), in whole art pixels. */
export const waveLeft = ({ stikX, waveRange }: SceneArt, lead: number) =>
  stikX - 54 - Math.round(lead * waveRange);
