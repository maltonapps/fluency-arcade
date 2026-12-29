import { Animated, Image, StyleSheet, View } from "react-native";

import { keyframes, stepRange } from "@/lib/pixelSteps";
import { useReduceMotion } from "@/lib/useReduceMotion";
import { useSpriteClock } from "@/lib/useSpriteClock";
import { useWide } from "@/lib/WideScreen";

import flameSheet from "../../../assets/brand/daily/flame.png";
import flameGrey from "../../../assets/brand/daily/flameGrey.png";

/** One frame: the flame's 16 × 20 art pixels at the web phone's 40 × 50, and at a desktop's 48 × 60. */
const FRAME = { width: 40, height: 50 };
const WIDE_FRAME = { width: 48, height: 60 };
/** The web's `flameFlicker` (dailyDone.module.css): the sheet's 3 frames, 480ms a loop. */
const FLICKER_MS = 480;
/** The web's `flameGrow`: 700ms after 300ms, in 4 steps to 0.4 of its size, then 4 to full. */
const GROW_DELAY_MS = 300;
const GROW_MS = 700;
const GROW = keyframes([0, 0.25, 1], 4);

/**
 * The streak card's pixel flame (round 69): grows up from its bottom, then
 * flickers; still at full size under Reduce Motion. `dim`, offline or after
 * the day changed: faded and grey, and still. The motion waits for the
 * sheet to load (`loaded`, which the card keeps from `onLoad`, so its other
 * parts start with it). Decorative.
 */
export function StreakFlame({
  dim = false,
  loaded = false,
  onLoad,
}: {
  dim?: boolean;
  loaded?: boolean;
  onLoad?: () => void;
}) {
  const frame = useWide() ? WIDE_FRAME : FRAME;
  const sheet = 3 * frame.width;
  const reduce = useReduceMotion();
  const still = reduce || dim;
  const flicker = useSpriteClock({ ms: FLICKER_MS, still: still || !loaded });
  const grow = useSpriteClock({
    ms: GROW_MS,
    delayMs: GROW_DELAY_MS,
    easing: GROW.easing,
    once: true,
    still: still || !loaded,
    rest: still ? "end" : "start",
  });

  return (
    <View aria-hidden style={[styles.frame, frame]}>
      {dim ? (
        <Image
          source={flameGrey}
          // Android fades a new image in over 300 ms; the flame shows at once.
          fadeDuration={0}
          style={[frame, styles.dim]}
        />
      ) : (
        <Animated.View
          style={[
            styles.frame,
            frame,
            {
              transform: [
                {
                  scale: grow.interpolate({
                    inputRange: GROW.inputRange,
                    outputRange: [0, 0.4, 1],
                  }),
                },
              ],
            },
          ]}
        >
          <Animated.Image
            source={flameSheet}
            fadeDuration={0}
            onLoad={onLoad}
            style={[
              {
                width: sheet,
                height: frame.height,
                transform: [
                  {
                    translateX: flicker.interpolate(stepRange(3, 0, -sheet)),
                  },
                ],
              },
            ]}
          />
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { overflow: "hidden", transformOrigin: "50% 100%" },
  dim: { opacity: 0.35 },
});
