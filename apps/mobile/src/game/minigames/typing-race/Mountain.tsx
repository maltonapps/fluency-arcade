import { Animated, Image, StyleSheet, View } from "react-native";

import { stepRange } from "@/lib/pixelSteps";
import { useReduceMotion } from "@/lib/useReduceMotion";
import { useSpriteClock } from "@/lib/useSpriteClock";

import ground from "../../../../assets/brand/avalanche/mountain-ground.png";
import hills from "../../../../assets/brand/avalanche/mountain-hills.png";
import sky from "../../../../assets/brand/avalanche/mountain-sky.png";
import { LAYER_HEIGHT, LAYER_WIDTH, SCROLL } from "./avalancheLayout";
import { useSceneArt } from "./useSceneArt";

const SHEETS = { sky, hills, ground } as const;

/** Copies of a sheet side by side: enough to cover a phone on its side with one sheet's width to scroll by. */
const COPIES = [0, 1, 2] as const;

/**
 * One of the mountain's layers along the scene's bottom, scrolling left by
 * one sheet's width a loop in whole steps, as the web's `scroll` keyframe
 * repeats its background; still before GO, at game over and with Reduce
 * Motion.
 */
function Layer({
  layer,
  still,
}: {
  layer: keyof typeof SHEETS;
  still: boolean;
}) {
  const reduceMotion = useReduceMotion();
  const { pt } = useSceneArt();
  const { ms, steps } = SCROLL[layer];
  const clock = useSpriteClock({ ms, still: still || reduceMotion });
  const translateX = clock.interpolate(stepRange(steps, 0, -pt(LAYER_WIDTH)));

  return (
    <Animated.View style={[styles.layer, { transform: [{ translateX }] }]}>
      {COPIES.map((i) => (
        <Image
          key={i}
          source={SHEETS[layer]}
          fadeDuration={0}
          style={{ width: pt(LAYER_WIDTH), height: pt(LAYER_HEIGHT[layer]) }}
        />
      ))}
    </Animated.View>
  );
}

/** The mountain's three parallax layers: sky, hills and the slope Stik rides. */
export function Mountain({ still }: { still: boolean }) {
  return (
    <View style={StyleSheet.absoluteFill}>
      <Layer layer="sky" still={still} />
      <Layer layer="hills" still={still} />
      <Layer layer="ground" still={still} />
    </View>
  );
}

const styles = StyleSheet.create({
  layer: { position: "absolute", bottom: 0, left: 0, flexDirection: "row" },
});
