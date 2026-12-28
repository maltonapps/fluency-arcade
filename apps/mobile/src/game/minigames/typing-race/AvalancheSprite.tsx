import type { ImageSourcePropType } from "react-native";

import { Sprite } from "@/features/wordbies/Sprite";
import { useReduceMotion } from "@/lib/useReduceMotion";

import flag from "../../../../assets/brand/avalanche/checkpoint-flag.png";
import wave from "../../../../assets/brand/avalanche/snow-wave.png";
import stik from "../../../../assets/brand/avalanche/stik-sledge.png";
import { FLAG, type Pose, STIK, WAVE } from "./avalancheLayout";
import { useSceneArt } from "./useSceneArt";

/** The web's Avalanche run sheets (`apps/web/public/brand/avalanche/`), their frames side by side. */
const SHEETS = {
  stik: { source: stik, ...STIK },
  wave: { source: wave, ...WAVE },
  flag: { source: flag, ...FLAG },
} satisfies Record<
  string,
  { source: ImageSourcePropType; width: number; height: number; frames: number }
>;

/**
 * One sprite from an Avalanche run sheet, its bottom left at (x, bottom) in
 * the scene (art pixels), showing a pose; held on its first frame before GO
 * and at game over (`still`) and with Reduce Motion, as the web's loops
 * stop. `delayMs` sets a loop apart from its neighbours' (the waves behind
 * the front). Decoration: what happens is said in text around it.
 */
export function AvalancheSprite({
  sheet,
  x,
  bottom,
  pose,
  still,
  delayMs,
  zIndex,
}: {
  sheet: keyof typeof SHEETS;
  x: number;
  bottom: number;
  pose: Pose;
  still: boolean;
  delayMs?: number;
  zIndex: number;
}) {
  const reduceMotion = useReduceMotion();
  const { pt } = useSceneArt();
  const { source, width, height, frames: across } = SHEETS[sheet];
  const { frame, frames = 1, ms = 0 } = pose;

  return (
    <Sprite
      source={source}
      frame={{ width: pt(width), height: pt(height) }}
      sheet={{ width: pt(width * across), height: pt(height) }}
      first={frame}
      frames={frames}
      ms={ms}
      delayMs={delayMs}
      still={still || reduceMotion || frames === 1}
      style={{ position: "absolute", left: pt(x), bottom: pt(bottom), zIndex }}
    />
  );
}
