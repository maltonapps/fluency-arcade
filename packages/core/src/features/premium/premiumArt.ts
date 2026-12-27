import type { PremiumFeatureId } from "./premiumFeatures.ts";

/** The theme colour each letter of the art stands for; a dot is empty. */
export const ART_COLORS = {
  i: "ink",
  w: "white",
  a: "accent",
  r: "rival",
  p: "player",
  f: "flame",
} as const;

/** The premium screen's icons (round 80), one letter a pixel, which the website and the app both draw. */
export const FEATURE_ART: Record<PremiumFeatureId, readonly string[]> = {
  noAds: [
    "iiiiiiiii",
    "iwwwwwwri",
    "iwaaaarwi",
    "iwaaarawi",
    "iwaaraawi",
    "iwaraaawi",
    "iwrwwwwwi",
    "iiiiiiiii",
  ],
  dailyTraining: [
    ".ii...ii.",
    "iii...iii",
    "ifiiiiifi",
    "ifiiiiifi",
    "iii...iii",
    ".ii...ii.",
  ],
  weeklyReport: [
    "iiiiiiii",
    "iwwwwwwi",
    "iwwwwpwi",
    "iwwpwpwi",
    "iwwpwpwi",
    "iapwapwi",
    "iwwwwwwi",
    "iiiiiiii",
  ],
  fullerStats: [
    "......aa",
    "......aa",
    "...pp.aa",
    "...pp.aa",
    "rr.pp.aa",
    "rr.pp.aa",
    "iiiiiiii",
  ],
  extraStories: [
    "rrrrrrrr",
    "rrrrrrrr",
    "rwrwwrwr",
    "rrrrrrrr",
    "rrrrrrrr",
    ".rr.....",
    ".r......",
  ],
  offlinePlay: [
    "...pp...",
    "...pp...",
    ".pppppp.",
    "..pppp..",
    "i..pp..i",
    "i......i",
    "iiiiiiii",
  ],
  memorySettings: [
    "..a.....",
    "iiaiiiii",
    "..a.....",
    ".....p..",
    "iiiiipii",
    ".....p..",
  ],
};

/** Premium's crown: the account menu's row and YOUR PLAN. */
export const CROWN_ART: readonly string[] = [
  "i...i...i",
  "ii.iai.ii",
  "iaiaaaiai",
  "iaaaaaaai",
  "iaararaai",
  "iiiiiiiii",
];
