import {
  rightPlot,
  slowPlot,
  solidPlot,
  speedPlot,
} from "@fluency-arcade/core/features/progress-page/chartPlots";

/** The lanes, top to bottom, each with the plot it draws, its height (SLOW's shorter) and whether it is premium. */
export const LANES = [
  { kind: "solid", build: solidPlot, height: 53, premium: false },
  { kind: "right", build: rightPlot, height: 53, premium: false },
  { kind: "speed", build: speedPlot, height: 53, premium: true },
  { kind: "slow", build: slowPlot, height: 32, premium: true },
] as const;

export type LaneKind = (typeof LANES)[number]["kind"];

/** The gap between the lanes and the dates under them. */
export const ROW_GAP = 6;
