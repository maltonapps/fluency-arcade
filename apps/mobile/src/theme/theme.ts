import type { ViewStyle } from "react-native";

/**
 * The mobile app's theme. Every value is copied from the web app, so the two
 * look alike; change them together.
 *
 * Source: `packages/web-ui/src/globals.css` (`:root`, at its phone step:
 * `--s: 1`, `--px: 4px`), the tile colour from
 * `apps/web/src/components/nav.module.css`, the flame from
 * `apps/web/src/features/daily/daily.module.css`, the Wordbook's inks from
 * `apps/web/src/features/wordbook/wordbook.module.css`, the tones' colours
 * from `apps/web/src/features/script-lesson/script.module.css`, and the fonts of
 * `apps/web/src/fonts/` (ADR 0003).
 */
export const colors = {
  ink: "#2a2440",
  screen: "#2a2440",
  board: "#fbf7fc",
  player: "#3dd6c0",
  rival: "#ff4d6d",
  accent: "#ffd23f",
  line: "#d6c9dd",
  playerInk: "#1e9c8a",
  rivalInk: "#e0284a",
  wrongInk: "#b8203f",
  muted: "#6b5f7d",
  /** The Wordbook's SOLID label, in its tag and its meter. */
  playerPale: "#b8eee5",
  /** The rival's claimed pairs on a shared Matching pairs board. */
  rivalPale: "#ffc7d0",
  /** A tile to place or pair, lighter than the board it sits on. */
  white: "#fff",
  accentPale: "#fff1b8",
  wrongPale: "#fce1e7",
  track: "#efe6f2",
  /** A dashed, switched-off card's edge (`--track-edge`). */
  trackEdge: "#b9aec6",
  strip: "#efe6f2",
  /** A language tile that isn't picked. */
  tile: "#332c4e",
  /** The same tile, a hub card and the bar's buttons under a browser's mouse. */
  tileHover: "#3b335a",
  /** An ARCADE tile's edge, its chip's and its badge's, and the tile's shadow (`arcade.module.css`). */
  tileEdge: "#5a4f78",
  tileShadow: "#1b1630",
  tileShadowHover: "#b8941b",
  /** A lesson square still to do and a script lesson tile's letter squares (`lessons.module.css`). */
  squareFaint: "rgba(214, 201, 221, 0.22)",
  /** The dark grid's lines over the screen colour. */
  gridLine: "rgba(255, 255, 255, 0.05)",
  shadow: "#000",
  /** A loading skeleton's stand-in for a number on a coloured tile: ink at 12% (the board's PROGRESS counts). */
  skeletonInk: "rgba(42, 36, 64, 0.12)",
  /** The streak flame's orange (`daily.module.css`). */
  flame: "#ff8a3d",
  /** The Wordbook's second line of text on the board and its good and bad stats (`wordbook.module.css`). */
  softInk: "#4a4060",
  goodInk: "#1f7a6c",
  badInk: "#a31f3a",
  /** The account page's DELETE ACCOUNT, a lighter red to read on the dark grid (`accountPage.module.css`). */
  deleteInk: "#ff7a93",
  /** The night sky behind the Wordbies graveyard, and the ink of its paper tags (`--night`). */
  night: "#14101f",
  /** The script lesson's second and third tones' pitch lines (`.tone2`, `.tone3` in `script-lesson/script.module.css`). */
  toneRise: "#d9a400",
  toneDip: "#7a4fd0",
  /** A gallery picture's wooden border, its lit and its dark edge, and a finished one's dark edge (`.wood` and `.goldWood` in `gallery/gallery.module.css`). */
  wood: "#b5743a",
  woodLight: "#d99a5b",
  woodDark: "#8a5326",
  goldDark: "#c99a12",
} as const;

/** What a browser draws a letter with that the two fonts lack. Expo sets `EXPO_OS` at build time; React Native's `Platform` can't load in the unit tests, which read this file. */
const PACK_FONTS =
  process.env.EXPO_OS === "web" ? ", var(--pack-fonts, sans-serif)" : "";

/**
 * Two fonts: Pixelify Sans for short game text, Jua for every target- or
 * base-language word and anything read as sentences. The words font's file
 * is Jua joined with the letters it lacks (accents, ¿ ¡), from the website's
 * fill font at its size (`scripts/joinWordsFont.py`, ADR 0003); a letter
 * neither has (kana, kanji, Chinese characters) is drawn by the device's own
 * font, in a browser the one the course's pack names (`PackFonts.web.tsx`).
 */
export const fonts = {
  pixel: `PixelifySans_400Regular${PACK_FONTS}`,
  pixelBold: `PixelifySans_700Bold${PACK_FONTS}`,
  words: `FluencyWords${PACK_FONTS}`,
} as const;

/** `--border`: every panel and control has a 4px edge. */
export const BORDER = 4;

/** `--px`: one pixel of a pixel heart. */
export const HEART_PX = 4;

/** A phone game HUD's heart pixel (round 74's slider). */
export const PHONE_HEART_PX = 3;

/** From this width the screen is a tablet's (the web's 600px breakpoint): a game keeps its card, study mode its panel. */
export const TABLET_WIDTH = 600;

/**
 * The answer controls' sizes in every game (#1306, the web's `--answer-h`,
 * `--tap` and `--answer-gap` in `globals.css`, #1305): an answer box's, a
 * pick's and the main button's height, a tile's and an icon button's, and
 * the gap between them. A tablet's are a step larger.
 */
export const ANSWER_SIZES = {
  phone: { height: 48, tap: 44, gap: 8 },
  tablet: { height: 52, tap: 48, gap: 10 },
} as const;

/** Under this height a phone is short (an iPhone SE's 667 and 360x780 included): Ticket office folds REPLAY and SLOWER beside the ticket while the keyboard is up (#1173). */
export const SHORT_HEIGHT = 800;

/** The dark grid's cell. */
export const GRID_CELL = 16;

/** An unblurred offset shadow, the pixel style's only shadow. */
export const pixelShadow = (offset: number, color: string = colors.shadow) =>
  `${offset}px ${offset}px 0 ${color}`;

/** A desktop control's `pixelShadow`, which the focus corners keep clear of (`web.css`). */
export const wideShadow = (offset: number, color: string = colors.shadow) =>
  ({
    boxShadow: pixelShadow(offset, color),
    "--focus-shadow": `${offset}px`,
  }) as ViewStyle;

/**
 * The arcade ready layer's insets from the board's edges (#881, the web's
 * `.readyLayer`): the tallest HUD band of the app's arcade games at the top
 * and their tallest answer area at the bottom, Dance-off's strip with its
 * two rows of tiles and the line under it (#1306, the web's `--ready-bottom`),
 * so START sits in the same spot in each, inside the scene.
 */
export const READY_INSET = { top: 92, bottom: 250 } as const;
