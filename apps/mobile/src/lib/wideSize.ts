/**
 * The website's desktop sizes for a browser window, as plain values with no
 * React; loadable by `node --test`.
 */

/** A window with room for the desktop layout. */
export interface Wide {
  /** The website's size step (`--s` in `packages/web-ui/src/globals.css`): its desktop sizes are multiplied by it. */
  s: number;
  /** A tablet held upright, too narrow for the widest rows. */
  upright: boolean;
}

/** `--s`'s steps, the largest first: from which width and height each counts. */
const STEPS = [
  { width: 2200, height: 1300, s: 2 },
  { width: 1600, height: 1040, s: 1.65 },
  { width: 1280, height: 880, s: 1.4 },
  { width: 1000, height: 760, s: 1.2 },
  { width: 740, height: 960, s: 1.15 },
] as const;

/** The desktop sizes for a window, or null under 600 wide, where a phone's layout stays. */
export function wideSize(width: number, height: number): Wide | null {
  if (width < 600) {
    return null;
  }

  const step = STEPS.find((at) => width >= at.width && height >= at.height);

  return { s: step?.s ?? 1, upright: width < 1200 && height >= width };
}
