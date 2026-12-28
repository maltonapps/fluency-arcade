import { RULES } from "@fluency-arcade/core/config/game";
import {
  arrivesAt,
  walkedAt,
  type Wordbie,
  type WordbiesState,
} from "@fluency-arcade/core/features/wordbies/wordbies";
import { type ReactNode, useState } from "react";
import { Image, StyleSheet, View } from "react-native";

import { Stik } from "@/features/coach/Stik";
import { ART } from "@/lib/pixelSteps";
import { useReduceMotion } from "@/lib/useReduceMotion";
import { colors } from "@/theme/theme";

import graveyard from "../../../assets/brand/wordbies/graveyard.png";
import { GROUND, STIK_LEFT, STOP, TAG, WORDBIE_SIZE } from "./wordbiesLayout";
import { Knockout, Miss, type SceneSize, Walker } from "./WordbiesWalkers";

/**
 * The graveyard (round 53, option A): Stik at the left, the Wordbies walking
 * in from the right with their words on paper tags, the ones just
 * knocked out and the ones that just reached Stik. `overlay` sits over it: the countdown or the WAVE
 * band. Everything stops while the run is paused. It takes the board's
 * room left over, so with the keyboard up it shrinks and stays in view, and
 * sends its walk and widest tag (`onRoom`) so Wordbies and tags never
 * overlap on a narrow phone (#1115).
 */
export function WordbiesScene({
  state,
  overlay,
  onRoom,
}: {
  state: WordbiesState;
  overlay: ReactNode;
  onRoom: (walk: number, wordbie: number, tag: number) => void;
}) {
  const reduceMotion = useReduceMotion();
  const [scene, setScene] = useState<SceneSize | null>(null);
  const paused = state.pausedAt !== null;
  const banded = state.bandUntil !== null;
  // The first to arrive (Hermes has no `toSorted`, and the run's list stays as it is).
  const closest = state.walking.reduce<Wordbie | undefined>(
    (first, w) => (first && arrivesAt(first) <= arrivesAt(w) ? first : w),
    undefined,
  );

  return (
    <View
      onLayout={(e) => {
        const { width, height } = e.nativeEvent.layout;

        setScene({ width, height });
        onRoom(width - STOP, WORDBIE_SIZE.width, TAG.maxWidth);
      }}
      style={styles.scene}
    >
      <Image source={graveyard} aria-hidden style={styles.graveyard} />
      <Stik
        key={banded ? `wave-${state.wave}` : `hurt-${state.hurtKey}`}
        pose={banded ? "right" : state.hurtKey > 0 ? "miss" : "idle"}
        reactMs={RULES.hitPauseMs}
        still={paused}
        style={styles.stik}
      />
      {scene && (
        <>
          {state.fallen.map((f) => (
            <Knockout
              key={`ko-${f.wordbie.id}`}
              fallen={f}
              scene={scene}
              still={reduceMotion || paused}
            />
          ))}
          {state.reached.map((r) => (
            <Miss
              key={`miss-${r.wordbie.id}`}
              reached={r}
              scene={scene}
              still={reduceMotion || paused}
            />
          ))}
          {state.walking.map((b) => (
            <Walker
              key={`${b.id}-${state.resumedAt ?? 0}`}
              wordbie={b}
              at={state.clockAt}
              walked={walkedAt(state, b)}
              scene={scene}
              closest={b === closest}
              paused={paused}
              still={reduceMotion}
            />
          ))}
        </>
      )}
      {overlay}
    </View>
  );
}

const styles = StyleSheet.create({
  scene: {
    flex: 1,
    minHeight: 60 * ART,
    overflow: "hidden",
    backgroundColor: colors.night,
    borderTopWidth: 4,
    borderColor: colors.ink,
  },
  // The art's own size, held to the bottom left; the night fills above and to the right.
  graveyard: {
    position: "absolute",
    bottom: 0,
    left: 0,
    width: 768,
    height: 240,
  },
  stik: { position: "absolute", bottom: GROUND, left: STIK_LEFT, zIndex: 1 },
});
