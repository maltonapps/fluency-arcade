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
import { useEffect, useState } from "react";
import { Animated, StyleSheet, View } from "react-native";

import { LINEAR, stepRange } from "@/lib/pixelSteps";
import { useSpriteClock } from "@/lib/useSpriteClock";
import { colors, fonts } from "@/theme/theme";

import { WordbieSprite } from "./Sprite";
import {
  GROUND,
  STOP,
  tagBottom,
  walkSteps,
  WORDBIE_SIZE,
} from "./wordbiesLayout";
import { Tag, tagHint } from "./WordbieTag";

/** The scene's size once laid out: a walk crosses its width, tags read its height. */
export type SceneSize = { width: number; height: number };

/** Where a held Wordbie stands: its walk's share still to go at `at`, across the scene. */
const heldX = (wordbie: Wordbie, at: number, scene: SceneSize) =>
  (scene.width - STOP) *
  (1 - Math.min(1, (at - wordbie.spawnAt) / wordbie.walkMs));

/**
 * A Wordbie walking at Stik: from the scene's right edge to Stik over its
 * walk time, one step a walk frame, started `walked` ms in (`walkedAt`, read
 * once when it mounts, so a later beat doesn't restart the walk). It stops
 * where it is while the run is paused, and is remounted when the run comes
 * back, so its walk always matches the run clock, even when it is drawn late
 * (#1114). From half its walk its tag fills in its answer as of `at`, the run
 * clock's last beat.
 */
export function Walker({
  wordbie,
  at,
  walked,
  scene,
  closest,
  paused,
  still,
}: {
  wordbie: Wordbie;
  at: number;
  walked: number;
  scene: SceneSize;
  closest: boolean;
  paused: boolean;
  still: boolean;
}) {
  const { walkMs } = wordbie;
  const [startedIn] = useState(walked);
  const [progress] = useState(() => new Animated.Value(startedIn / walkMs));

  useEffect(() => {
    if (paused) {
      return;
    }

    const walk = Animated.timing(progress, {
      toValue: 1,
      duration: Math.max(0, walkMs - startedIn),
      easing: LINEAR,
      useNativeDriver: true,
    });

    walk.start();

    return () => walk.stop();
  }, [progress, paused, walkMs, startedIn]);

  const translateX = progress.interpolate(
    stepRange(walkSteps(walkMs), scene.width - STOP, 0),
  );

  return (
    <Animated.View
      style={[
        styles.walker,
        closest && styles.closest,
        { transform: [{ translateX }] },
      ]}
    >
      <WordbieSprite still={still || paused} />
      {/* After the sprite: a tag stepped down over its Wordbie (a short scene) stays on top of it. */}
      <Tag
        t={wordbie.round.prompt}
        hint={tagHint(wordbie, at)}
        bottom={tagBottom(wordbie.tagLevel, scene.height)}
        tone={closest ? "closest" : "plain"}
      />
    </Animated.View>
  );
}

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
        { transform: [{ translateX: heldX(wordbie, at, scene) }] },
      ]}
    >
      <WordbieSprite knockoutMs={WORDBIES.knockoutMs} still={still} />
      <Tag
        t={heldTag(wordbie)}
        bottom={tagBottom(wordbie.tagLevel, scene.height)}
        tone="hit"
      />
      {!wrong && (
        <Animated.Text
          style={[styles.plusOne, { transform: [{ translateY }] }]}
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
        styles.missed,
        { opacity, transform: [{ translateX: heldX(wordbie, at, scene) }] },
      ]}
    >
      <WordbieSprite still />
      <Tag
        t={heldTag(wordbie)}
        bottom={tagBottom(wordbie.tagLevel, scene.height)}
        tone="miss"
      />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  walker: {
    position: "absolute",
    bottom: GROUND,
    left: STOP,
    zIndex: 2,
    ...WORDBIE_SIZE,
  },
  // The closest to Stik: its tag on top.
  closest: { zIndex: 3 },
  // Over the walkers, so the answer reads.
  missed: { zIndex: 4 },
  plusOne: {
    position: "absolute",
    bottom: WORDBIE_SIZE.height + 44,
    alignSelf: "center",
    fontFamily: fonts.pixelBold,
    fontSize: 22,
    color: colors.accent,
    textShadowColor: colors.night,
    textShadowOffset: { width: 3, height: 3 },
    textShadowRadius: 0,
  },
});
