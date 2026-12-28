import {
  Animated,
  type ImageSourcePropType,
  type StyleProp,
  View,
  type ViewStyle,
} from "react-native";

import { heldRange, stepRange } from "@/lib/pixelSteps";
import { useSpriteClock } from "@/lib/useSpriteClock";

import wordbieSheet from "../../../assets/brand/wordbies/wordbie.png";
import { WORDBIE_SIZE } from "./wordbiesLayout";

type Size = { width: number; height: number };

/**
 * One sprite of a sheet, its frames side by side: frames
 * `first` to `first + frames - 1` play over `ms`, one jump a frame, on a
 * loop or `once` (holding the last, then calling `onEnd`), after `delayMs`
 * on the first frame. `order` plays these frames in turn instead, for a
 * move that repeats one (Road signs' wheelie). A new `replay` plays it again.
 * `still` holds the first frame (reduced motion, or a paused run).
 * Decorative: what it shows is said around it.
 */
export function Sprite({
  source,
  frame,
  sheet,
  first = 0,
  frames,
  order,
  ms,
  once = false,
  delayMs = 0,
  still = false,
  replay,
  onEnd,
  style,
}: {
  source: ImageSourcePropType;
  frame: Size;
  sheet: Size;
  first?: number;
  ms: number;
  once?: boolean;
  delayMs?: number;
  still?: boolean;
  replay?: number | string;
  onEnd?: () => void;
  style?: StyleProp<ViewStyle>;
} & (
  | { frames: number; order?: never }
  | { order: readonly number[]; frames?: never }
)) {
  const progress = useSpriteClock({ ms, still, once, delayMs, replay, onEnd });

  const translateX = progress.interpolate(
    order
      ? heldRange(order.map((cell) => -cell * frame.width))
      : stepRange(
          frames,
          -first * frame.width,
          -(first + frames) * frame.width,
        ),
  );

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[{ ...frame, overflow: "hidden" }, style]}
    >
      <Animated.Image
        source={source}
        fadeDuration={0}
        style={{
          ...sheet,
          transform: [{ translateX }],
        }}
      />
    </View>
  );
}

/** The Wordbie sheet: 4 walk frames, then the knockout's 5 (hit flash, stagger, crumble, pages, dust). */
const WORDBIE_SHEET = {
  width: 9 * WORDBIE_SIZE.width,
  height: WORDBIE_SIZE.height,
};

/** A Wordbie walking, or knocked out (its knockout frames once, over `knockoutMs`). */
export function WordbieSprite({
  knockoutMs,
  still,
  delayMs,
  style,
}: {
  knockoutMs?: number;
  still: boolean;
  /** Holds the first frame this long before walking, so a group doesn't step together. */
  delayMs?: number;
  style?: StyleProp<ViewStyle>;
}) {
  if (knockoutMs !== undefined) {
    return (
      <Sprite
        source={wordbieSheet}
        frame={WORDBIE_SIZE}
        sheet={WORDBIE_SHEET}
        first={4}
        frames={5}
        ms={knockoutMs}
        once
        still={still}
        style={style}
      />
    );
  }

  return (
    <Sprite
      source={wordbieSheet}
      frame={WORDBIE_SIZE}
      sheet={WORDBIE_SHEET}
      frames={4}
      delayMs={delayMs}
      ms={640}
      still={still}
      style={style}
    />
  );
}
