import {
  type Traveller,
  type TravellerFace,
  TRAVELLERS,
} from "@fluency-arcade/core/game/minigames/numbers/ticketOffice";
import { useState } from "react";
import { Animated, View } from "react-native";

import { heldRange } from "@/lib/pixelSteps";
import { useReduceMotion } from "@/lib/useReduceMotion";
import { useSpriteClock } from "@/lib/useSpriteClock";

import sheet from "../../../../assets/brand/ticket-office/travellers.png";
import { CELL, FACES, pt } from "./sceneLayout";

const SIZE = { width: pt(CELL.width), height: pt(CELL.height) };

/**
 * A traveller's sprite (the web's `public/brand/ticket-office/travellers.png`,
 * a row each, 32 × 40 art-pixel cells): who they are, their face's frames in
 * turn, and its hop or fume, which plays its times and then stands where
 * the web's ends. Held on the face's first frame with Reduce Motion.
 * `mirrored` faces them left, walking off. Decorative: the ticket and the
 * bubble say what happens.
 */
export function TravellerSprite({
  who,
  face,
  mirrored = false,
}: {
  who: Traveller;
  face: TravellerFace | "walk" | "stomp";
  mirrored?: boolean;
}) {
  const still = useReduceMotion();
  const { frames, ms = 0, times, x = [0], y = [0] } = FACES[face];
  const [done, setDone] = useState(false);
  const plays = times ?? 1;
  const clock = useSpriteClock({
    ms: ms * plays,
    still: still || ms === 0,
    once: times !== undefined,
    onEnd: () => setDone(true),
  });
  /** `values` (art pixels, `by` a cell's size for frames) held in turn, `plays` times over. */
  const stepped = (values: readonly number[], by = 1) =>
    still
      ? pt(values[0] * by)
      : clock.interpolate(
          heldRange(
            Array.from({ length: plays }, () => values)
              .flat()
              .map((v) => pt(v * by)),
          ),
        );
  const moved = !still && !done;

  return (
    <Animated.View
      aria-hidden
      style={{
        ...SIZE,
        transform: [
          { translateX: moved ? stepped(x) : 0 },
          { translateY: moved ? stepped(y) : 0 },
          { scaleX: mirrored ? -1 : 1 },
        ],
      }}
    >
      <View style={{ ...SIZE, overflow: "hidden" }}>
        <Animated.Image
          source={sheet}
          style={{
            width: pt(CELL.width * CELL.columns),
            height: pt(CELL.height * TRAVELLERS.length),
            transform: [
              { translateX: stepped(frames, -CELL.width) },
              { translateY: pt(-TRAVELLERS.indexOf(who) * CELL.height) },
            ],
          }}
        />
      </View>
    </Animated.View>
  );
}
