import type { TextStyle, ViewStyle } from "react-native";

import { useWide } from "@/lib/WideScreen";
import { colors, pixelShadow } from "@/theme/theme";

import type { CoverSizes } from "./coverFont";

/** A type size that follows the window's width (`fluid`). */
type Fluid = { least: number; vw: number; most: number };

/** The parts of a question board, for a desktop. */
interface BoardStyles {
  hud: ViewStyle;
  you: TextStyle;
  best: TextStyle;
  score: TextStyle;
  points: TextStyle;
  plate: ViewStyle;
  plateName: TextStyle;
  start: ViewStyle;
  startLabel: TextStyle;
  area: ViewStyle;
  /** The prompt's room each side (`area`'s padding). */
  areaPad: number;
  prompt: Fluid;
  sentence: Fluid;
  count: Fluid;
  go: Fluid;
  goBox: ViewStyle;
  fuse: ViewStyle;
  band: ViewStyle;
  bandLabel: { fontSize: number; letterSpacing: number };
  bandWord: { fontSize: number };
  /** A band that covers its strip whole (Sentence building's). */
  cover: CoverSizes;
  strip: ViewStyle;
  input: TextStyle;
  placeholder: string;
  send: ViewStyle;
  sendLabel: TextStyle;
}

/** The website's desktop sizes at `--s: 1` (`game.module.css`): the board is drawn at the window's step (`Zoomed`). */
const WIDE: BoardStyles = {
  hud: { gap: 16, paddingTop: 14, paddingHorizontal: 20, paddingBottom: 12 },
  // 10 from the hearts, where the row's parts are 16 apart.
  you: { marginRight: -6, fontSize: 18 },
  best: { marginBottom: 4, fontSize: 12, lineHeight: 12, letterSpacing: 0 },
  score: { fontSize: 32, lineHeight: 32 },
  points: { paddingHorizontal: 8, paddingVertical: 3, fontSize: 20 },
  plate: { height: 34, paddingTop: 3, paddingHorizontal: 17 },
  plateName: { fontSize: 16, lineHeight: 16 },
  start: {
    minWidth: 260,
    paddingVertical: 16,
    paddingHorizontal: 36,
    boxShadow: pixelShadow(6, colors.ink),
  },
  startLabel: { fontSize: 44, lineHeight: 52, letterSpacing: 4 },
  area: {
    gap: 14,
    minHeight: 220,
    paddingTop: 16,
    paddingHorizontal: 16,
    paddingBottom: 56,
  },
  areaPad: 16,
  prompt: { least: 40, vw: 10, most: 88 },
  sentence: { least: 30, vw: 7, most: 66 },
  count: { least: 110, vw: 30, most: 200 },
  go: { least: 76, vw: 22, most: 140 },
  goBox: { paddingVertical: 10, paddingHorizontal: 32 },
  fuse: { maxWidth: 360, height: 10, marginTop: 6 },
  band: {
    alignContent: "center",
    minHeight: 56,
    rowGap: 4,
    paddingVertical: 8,
    paddingHorizontal: 20,
  },
  bandLabel: { fontSize: 18, letterSpacing: 2 },
  bandWord: { fontSize: 28 },
  cover: { label: 22, gap: 8, padX: 20, padY: 8, most: 30 },
  strip: { paddingTop: 14, paddingHorizontal: 20, paddingBottom: 18 },
  input: { paddingHorizontal: 14, fontSize: 24, backgroundColor: colors.white },
  placeholder: "#8a7fa6",
  send: {
    minWidth: 110,
    paddingHorizontal: 18,
    boxShadow: pixelShadow(4, colors.ink),
  },
  sendLabel: { fontSize: 22 },
};

/** Matching pairs' fuse on a desktop, along the top of its board. */
export const EDGE_FUSE: ViewStyle = {
  gap: 4,
  width: "100%",
  maxWidth: "100%",
  height: 12,
  marginTop: 0,
};

const same = (size: number): Fluid => ({ least: size, vw: 0, most: size });

/** In a low window (`Wide.low`), a phone held sideways included: the website's `@container duel (max-height: 472px)`. */
const LOW: BoardStyles = {
  hud: { gap: 16, paddingVertical: 6, paddingHorizontal: 12 },
  you: { marginRight: -8, fontSize: 13 },
  best: { ...WIDE.best, marginBottom: 2, fontSize: 11 },
  score: { fontSize: 22, lineHeight: 22 },
  points: { paddingHorizontal: 6, paddingVertical: 2, fontSize: 15 },
  plate: { height: 26, paddingTop: 4, paddingHorizontal: 10 },
  plateName: { fontSize: 12, lineHeight: 12 },
  start: {
    ...WIDE.start,
    minWidth: 180,
    minHeight: 0,
    paddingVertical: 8,
    paddingHorizontal: 24,
  },
  startLabel: { fontSize: 28, lineHeight: 34, letterSpacing: 4 },
  area: {
    gap: 6,
    minHeight: 0,
    paddingTop: 8,
    paddingHorizontal: 12,
    paddingBottom: 44,
  },
  areaPad: 12,
  prompt: { least: 28, vw: 10, most: 56 },
  sentence: { least: 22, vw: 7, most: 40 },
  count: same(80),
  go: same(56),
  goBox: { paddingVertical: 6, paddingHorizontal: 20 },
  fuse: { maxWidth: 360, height: 8, marginTop: 2 },
  band: {
    alignContent: "center",
    minHeight: 44,
    rowGap: 4,
    paddingVertical: 4,
    paddingHorizontal: 12,
  },
  bandLabel: { fontSize: 14, letterSpacing: 2 },
  bandWord: { fontSize: 22 },
  cover: { label: 18, gap: 8, padX: 12, padY: 4, most: 30 },
  strip: { paddingVertical: 8, paddingHorizontal: 12 },
  input: { ...WIDE.input, paddingHorizontal: 10, fontSize: 20 },
  placeholder: WIDE.placeholder,
  send: { ...WIDE.send, paddingHorizontal: 14 },
  sendLabel: { fontSize: 18 },
};

/** A question board's desktop styles, over each part's own; null on a phone's layout. The part is inside a `Zoomed`. */
export function useBoardStyles(): BoardStyles | null {
  const wide = useWide();

  return wide && (wide.low ? LOW : WIDE);
}
