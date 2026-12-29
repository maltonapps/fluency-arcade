import type { Wordbie } from "@fluency-arcade/core/features/wordbies/wordbies";
import { useEffect, useState } from "react";
import { Animated, StyleSheet } from "react-native";

import { LINEAR, stepRange } from "@/lib/pixelSteps";
import { useWide } from "@/lib/WideScreen";

import { WordbieSprite } from "./Sprite";
import { useSceneLook } from "./useSceneLook";
import { placed, type SceneSize, tagBottom, walkSteps } from "./wordbiesLayout";
import { Tag, tagHint } from "./WordbieTag";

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
  const wide = useWide() !== null;
  const look = useSceneLook();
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
    stepRange(walkSteps(walkMs), scene.width - look.stop, 0),
  );

  return (
    <Animated.View
      role={wide ? "listitem" : undefined}
      style={[
        styles.walker,
        placed(look),
        closest && styles.closest,
        { transform: [{ translateX }] },
      ]}
    >
      <WordbieSprite still={still || paused} />
      {/* After the sprite: a tag stepped down over its Wordbie (a short scene) stays on top of it. */}
      <Tag
        t={wordbie.round.prompt}
        hint={tagHint(wordbie, at)}
        bottom={tagBottom(wordbie.tagLevel, scene.height, look)}
        tone={closest ? "closest" : "plain"}
      />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  walker: { position: "absolute", zIndex: 2 },
  // The closest to Stik: its tag on top.
  closest: { zIndex: 3 },
});
