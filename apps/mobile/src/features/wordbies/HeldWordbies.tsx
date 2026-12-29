import { WORDBIES } from "@fluency-arcade/core/config/game";
import type {
  Fallen,
  Reached,
  Wordbie,
} from "@fluency-arcade/core/features/wordbies/wordbies";
import {
  heldTag,
  knockoutPoints,
} from "@fluency-arcade/core/features/wordbies/wordbiesHints";
import { Animated, StyleSheet, View } from "react-native";

import { stepRange } from "@/lib/pixelSteps";
import { useSpriteClock } from "@/lib/useSpriteClock";
import { colors, fonts } from "@/theme/theme";

import { WordbieSprite } from "./Sprite";
import { useSceneLook } from "./useSceneLook";
import { placed, type SceneSize, tagBottom } from "./wordbiesLayout";
import { Tag } from "./WordbieTag";

/** Where a held Wordbie stands: its walk's share still to go at `at`, across `walk`. */
const heldX = (wordbie: Wordbie, at: number, walk: number) =>
  walk * (1 - Math.min(1, (at - wordbie.spawnAt) / wordbie.walkMs));

/** A Wordbie just knocked out, held where it stood: its answer on a teal tag (only its word with PICK, `heldTag`), its points rising (+0 once letters showed; none when a wrong pick cleared it), and its knockout frames. */
export function Knockout({
  fallen: { wordbie, at, wrong },
  scene,
  still,
}: {
  fallen: Fallen;
  scene: SceneSize;
  still: boolean;
}) {
  const look = useSceneLook();
  const { points, wordbie: size } = look;
  const translateY = useSpriteClock({
    ms: WORDBIES.knockoutMs,
    still,
    once: true,
  }).interpolate(stepRange(5, 0, -30));

  return (
    <View
      aria-hidden
      style={[
        styles.walker,
        placed(look),
        {
          transform: [
            { translateX: heldX(wordbie, at, scene.width - look.stop) },
          ],
        },
      ]}
    >
      <WordbieSprite knockoutMs={WORDBIES.knockoutMs} still={still} />
      <Tag
        t={heldTag(wordbie)}
        bottom={tagBottom(wordbie.tagLevel, scene.height, look)}
        tone="hit"
      />
      {!wrong && (
        <Animated.Text
          style={[
            styles.plusOne,
            {
              bottom: size.height + points.above,
              fontSize: points.font,
              transform: [{ translateY }],
            },
          ]}
        >
          +{knockoutPoints(wordbie, at)}
        </Animated.Text>
      )}
    </View>
  );
}

/** A Wordbie that just reached Stik, held where it reached him: its answer on a red tag (only its word with PICK, `heldTag`), then it fades. */
export function Miss({
  reached: { wordbie, at },
  scene,
  still,
}: {
  reached: Reached;
  scene: SceneSize;
  still: boolean;
}) {
  const look = useSceneLook();
  // The web's fade: whole for most of the time, then two steps down.
  const opacity = useSpriteClock({
    ms: WORDBIES.missTagMs,
    still,
    once: true,
  }).interpolate({
    inputRange: [0, 0.7, 0.7, 0.85, 0.85, 1],
    outputRange: [1, 1, 0.6, 0.6, 0.3, 0.3],
  });

  return (
    <Animated.View
      aria-hidden
      style={[
        styles.walker,
        placed(look),
        styles.missed,
        {
          opacity,
          transform: [
            { translateX: heldX(wordbie, at, scene.width - look.stop) },
          ],
        },
      ]}
    >
      <WordbieSprite still />
      <Tag
        t={heldTag(wordbie)}
        bottom={tagBottom(wordbie.tagLevel, scene.height, look)}
        tone="miss"
      />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  walker: { position: "absolute", zIndex: 2 },
  // Over the walkers, so the answer reads.
  missed: { zIndex: 4 },
  plusOne: {
    position: "absolute",
    alignSelf: "center",
    fontFamily: fonts.pixelBold,
    color: colors.accent,
    textShadowColor: colors.night,
    textShadowOffset: { width: 3, height: 3 },
    textShadowRadius: 0,
  },
});
