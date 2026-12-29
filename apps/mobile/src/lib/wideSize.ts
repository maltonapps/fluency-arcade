/**
 * The website's desktop sizes for a browser window, as plain values with no
 * React; loadable by `node --test`.
 */

/** Which of the website's page frames a screen has: an arcade game's, a duel's on the question board, a menu page's (`nav.module.css`), the Wordbook's, which premium has too and is a narrower menu page, or a message's, such as the 404 page (`errorMessage.module.css`). */
export type WideFrame = "game" | "duel" | "menu" | "wordbook" | "message";

/** A window with room for the desktop layout. */
export interface Wide {
  /** The website's size step (`--s`, or a menu page's `--s-menu`, in `packages/web-ui/src/globals.css`): its desktop sizes are multiplied by it. */
  s: number;
  /** A tablet held upright, too narrow for the widest rows. */
  upright: boolean;
  /** Wide enough for a desktop's widest rows, not a tablet's. */
  desktop: boolean;
  /** `Screen` draws the whole page at the step, so its parts have the website's `--s: 1` sizes. A game multiplies its own. */
  zoomed: boolean;
  /** One percent of the window's width, before the step. */
  vw: number;
  /** Too low for a board's full sizes: its parts take the website's short ones (`useBoardStyles`). */
  low: boolean;
  /** Tall enough for game over's strip of the scene (the website's `.overStrip`): a phone held sideways isn't. */
  strip: boolean;
  /** The page's widest, a duel's tallest and its margins, before the step. */
  frame: {
    maxWidth: number;
    maxHeight?: number;
    paddingHorizontal: number;
    paddingTop: number;
    paddingBottom: number;
    gap?: number;
  };
  /** The page's room inside its margins, before the step. */
  inside: number;
  /** Its height inside its margins, before the step. */
  tall: number;
  /** Too narrow for a page's bar at its full size: its title is a phone's. */
  shortBar: boolean;
}

/** `--s`'s steps, the largest first: from which width and height each counts. */
const STEPS = [
  { width: 2200, height: 1300, s: 2 },
  { width: 1600, height: 1040, s: 1.65 },
  { width: 1280, height: 880, s: 1.4 },
  { width: 1000, height: 760, s: 1.2 },
  { width: 740, height: 960, s: 1.15 },
] as const;

/** `--s-menu`'s steps. An upright tablet's is `UPRIGHT_MENU_STEP`. */
const MENU_STEPS = [
  { width: 2200, height: 1300, s: 1.8 },
  { width: 1600, height: 1040, s: 1.5 },
  { width: 1200, height: 760, s: 1.25 },
] as const;

const UPRIGHT_MENU_STEP = 1.15;

/** From this width a window is a desktop's, not a tablet's. */
const DESKTOP_WIDTH = 1200;

/** A bar narrower than this has a phone's title. */
const FULL_BAR = 720;

const GAME = {
  maxWidth: 1220,
  paddingHorizontal: 20,
  paddingTop: 24,
  paddingBottom: 24,
};

const DUEL = { ...GAME, maxWidth: 860, maxHeight: 820 };

const FRAMES = { game: GAME, duel: DUEL };

/** The website's short layout starts at a duel 472 high inside its margins (`@container duel` in `game.module.css`). */
const LOW = 472 + GAME.paddingTop + GAME.paddingBottom;

/** From this height game over has its strip of the scene. */
const STRIP_HEIGHT = 500;

/** A board's edges, both sides. */
const EDGES = 8;

const MESSAGE = {
  maxWidth: 1280,
  paddingHorizontal: 48,
  paddingTop: 28,
  paddingBottom: 36,
  gap: 28,
};

/** A menu page's frame: `desktop` wide inside its margins, and less on a tablet. */
function menuFrame(width: number, upright: boolean, desktop: number) {
  const paddingHorizontal = upright ? 28 : 40;
  const inside = upright ? 640 : width < DESKTOP_WIDTH ? 1060 : desktop;

  return {
    maxWidth: inside + 2 * paddingHorizontal,
    paddingHorizontal,
    paddingTop: 28,
    paddingBottom: 32,
    gap: 22,
  };
}

/** The desktop sizes for a window, or null under 600 wide, where a phone's layout stays. */
export function wideSize(
  width: number,
  height: number,
  kind: WideFrame = "game",
): Wide | null {
  if (width < 600) {
    return null;
  }

  const menu = kind === "menu" || kind === "wordbook";
  const upright = width < DESKTOP_WIDTH && height >= width;
  const step = (menu ? MENU_STEPS : STEPS).find(
    (at) => width >= at.width && height >= at.height,
  );
  const s = step?.s ?? (menu && upright ? UPRIGHT_MENU_STEP : 1);
  const frame = menu
    ? menuFrame(width, upright, kind === "menu" ? 1152 : 1064)
    : kind === "message"
      ? MESSAGE
      : FRAMES[kind];
  const inside =
    Math.min(width / s, frame.maxWidth) - 2 * frame.paddingHorizontal;

  const tallest = kind === "duel" ? DUEL.maxHeight : Infinity;

  return {
    s,
    upright,
    desktop: width >= DESKTOP_WIDTH,
    zoomed: menu || kind === "message",
    vw: width / 100 / s,
    low: height <= LOW,
    strip: height >= STRIP_HEIGHT,
    frame,
    inside,
    tall:
      Math.min(height / s, tallest) - frame.paddingTop - frame.paddingBottom,
    shortBar: inside * s < FULL_BAR,
  };
}

/** CSS's `clamp(least, vw, most)`, before the step. */
export const fluid = (
  { least, vw, most }: { least: number; vw: number; most: number },
  wide: Wide,
) => Math.max(least, Math.min(vw * wide.vw, most));

/** The width inside a board's edges, before the step. */
export const boardRoom = ({ inside }: Wide) => inside - EDGES;
