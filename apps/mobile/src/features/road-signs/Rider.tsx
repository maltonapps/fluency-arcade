import { useState } from "react";
import { Animated, StyleSheet, View } from "react-native";

import { Sprite } from "@/features/wordbies/Sprite";
import { keyframes } from "@/lib/pixelSteps";
import { useReduceMotion } from "@/lib/useReduceMotion";
import { useSpriteClock } from "@/lib/useSpriteClock";
import { colors } from "@/theme/theme";

import cone from "../../../assets/brand/road-signs/cone.png";
import scooter from "../../../assets/brand/road-signs/stik-scooter.png";
import {
  CONE,
  FROM_BOTTOM,
  type Ride,
  RIDER,
  riderLeft,
  RIDES,
} from "./roadLayout";

/** The web's `sparks`: 480 ms, back and up from the wheel in three places, then gone. */
const SPARKS = { ms: 480, ...keyframes([0, 0.34, 0.67, 1]) };

/** The web's `coneFly`: 900 ms, spinning away from the front wheel in an arc, then gone. */
const CONE_FLY = {
  ms: 900,
  ...keyframes([0, 0.16, 0.33, 0.5, 0.66, 0.83, 1]),
};
const CONE_X = [0, 8, 16, 26, 36, 46, 46];
const CONE_Y = [0, -14, -22, -24, -18, -6, -6];
const CONE_TURN = [0, 90, 180, 270, 0, 90, 90].map(
  (deg) => `${String(deg)}deg`,
);
/** Shown until the last keyframe. */
const CONE_OPACITY = [1, 1, 1, 1, 1, 1, 0];

/** Three sparks off the back wheel: each one's place, in art pixels from the wheel's, and colour. */
const SPARK_SPOTS = [
  { x: 0, y: 0, color: colors.player },
  { x: -5, y: -4, color: colors.player },
  { x: -9, y: 1, color: colors.board },
] as const;

/**
 * Stik on his scooter, a third of the way along with his wheels on the near
 * lane, with the sparks of a wheelie or the cone a wobble sends flying. A
 * new `fxKey` (the outcome's) plays the same one again. His sheet and the
 * cone stay mounted, so neither has to load as it starts to move.
 */
export function Rider({
  ride,
  fxKey,
  width,
  art,
}: {
  ride: Ride;
  fxKey: number;
  width: number;
  art: number;
}) {
  const reduceMotion = useReduceMotion();
  // The outcome whose wheelie or wobble has ended: he rides on, or has stopped.
  const [ended, setEnded] = useState<number | null>(null);

  // A new run counts its outcomes from the start again.
  if (ride === "parked" && ended !== null) {
    setEnded(null);
  }

  const { then } = RIDES[ride];
  const once = then !== undefined && ended !== fxKey;
  const { cells, ms } = RIDES[once ? ride : (then ?? ride)];
  const missed = ride === "wobble" || ride === "stopped";

  return (
    <View
      style={[
        styles.part,
        {
          bottom: FROM_BOTTOM.rider * art,
          left: riderLeft(width, art),
          width: RIDER.width * art,
          height: RIDER.height * art,
        },
      ]}
    >
      <Sprite
        source={scooter}
        frame={{ width: RIDER.width * art, height: RIDER.height * art }}
        sheet={{
          width: RIDER.cells * RIDER.width * art,
          height: RIDER.height * art,
        }}
        order={cells}
        ms={ms}
        once={once}
        replay={`${ride}-${String(fxKey)}`}
        onEnd={() => {
          // A loop's end is its unmount, never this.
          setEnded(fxKey);
        }}
        still={reduceMotion || cells.length === 1}
      />
      {ride === "wheelie" && !reduceMotion && <Sparks key={fxKey} art={art} />}
      <Cone flying={missed && !reduceMotion} fxKey={fxKey} art={art} />
    </View>
  );
}

function Sparks({ art }: { art: number }) {
  const { ms, easing, inputRange } = SPARKS;
  const clock = useSpriteClock({ ms, easing, still: false, once: true });
  const move = (steps: readonly number[]) =>
    clock.interpolate({ inputRange, outputRange: steps.map((n) => n * art) });

  return (
    <Animated.View
      style={[
        styles.part,
        {
          bottom: 3 * art,
          left: 2 * art,
          width: 2 * art,
          height: 2 * art,
          opacity: clock.interpolate({ inputRange, outputRange: [1, 1, 1, 0] }),
          transform: [
            { translateX: move([0, -3, -6, -6]) },
            { translateY: move([0, -2, -3, -3]) },
          ],
        },
      ]}
    >
      {SPARK_SPOTS.map(({ x, y, color }) => (
        <View
          key={x}
          style={[
            styles.part,
            {
              top: y * art,
              left: x * art,
              width: 2 * art,
              height: 2 * art,
              backgroundColor: color,
            },
          ]}
        />
      ))}
    </Animated.View>
  );
}

/** The traffic cone: unseen until a miss sends it `flying`. */
function Cone({
  flying,
  fxKey,
  art,
}: {
  flying: boolean;
  fxKey: number;
  art: number;
}) {
  const { ms, easing, inputRange } = CONE_FLY;
  const clock = useSpriteClock({
    ms,
    easing,
    still: !flying,
    once: true,
    replay: fxKey,
    rest: "end",
  });
  const move = (steps: readonly number[]) =>
    clock.interpolate({ inputRange, outputRange: steps.map((n) => n * art) });

  return (
    <Animated.Image
      source={cone}
      fadeDuration={0}
      style={[
        styles.part,
        {
          bottom: 0,
          left: 58 * art,
          width: CONE * art,
          height: CONE * art,
          opacity: clock.interpolate({ inputRange, outputRange: CONE_OPACITY }),
          transform: [
            { translateX: move(CONE_X) },
            { translateY: move(CONE_Y) },
            {
              rotate: clock.interpolate({ inputRange, outputRange: CONE_TURN }),
            },
          ],
        },
      ]}
    />
  );
}

const styles = StyleSheet.create({ part: { position: "absolute" } });
