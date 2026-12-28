/**
 * Avalanche run's scene in the app (#1187), as the web's phone layout
 * (`avalanche.module.css` under 600px, round 61 option A) draws it: the
 * sheets' frames and where each part stands, in art pixels from the scene's
 * bottom left, and Stik's poses on his sheet. Plain values with no React.
 */
import type { SledPose } from "@fluency-arcade/core/game/minigames/typing-race/avalanche";

/** A frame or a loop on a sheet: its first frame, how many frames loop, and one loop's length (ms). */
export interface Pose {
  frame: number;
  frames?: number;
  ms?: number;
}

/** The sky sheet's own colour, above where the sheet ends. */
export const SKY = "#a8f0e4";

/**
 * Each mountain layer's sheet: 384 art pixels wide and, in the app, only its
 * drawn rows above the scene's bottom (the web's are 120 tall, transparent
 * above the hills and the slope), so each scroll step blends fewer pixels.
 * And how long one sheet's width takes to scroll by, in how many steps.
 */
export const LAYER_WIDTH = 384;
export const LAYER_HEIGHT = { sky: 120, hills: 62, ground: 24 } as const;
export const SCROLL = {
  sky: { ms: 60_000, steps: 384 },
  hills: { ms: 14_000, steps: 384 },
  ground: { ms: 2_400, steps: 96 },
} as const;

/** The sheets: each frame's size and how many frames sit side by side. */
export const STIK = { width: 56, height: 40, frames: 11 } as const;
export const WAVE = { width: 72, height: 100, frames: 5 } as const;
export const FLAG = { width: 24, height: 44, frames: 2 } as const;

/** Where Stik stands on the slope. */
export const STIK_BOTTOM = 14;

/** Stik's sheet: ride 0–1, stumble 3, tumble 4–7, dusted 8, cheer 9–10. */
export const SLED_POSES: Record<SledPose, Pose> = {
  ride: { frame: 0, frames: 2, ms: 320 },
  stumble: { frame: 3 },
  tumble: { frame: 4, frames: 4, ms: 360 },
  dusted: { frame: 8 },
  cheer: { frame: 9, frames: 2, ms: 500 },
};

/** The wave churns over frames 0–3, and surges on frame 4 as it catches Stik. */
export const CHURN: Pose = { frame: 0, frames: 4, ms: 480 };
export const SURGE: Pose = { frame: 4 };
