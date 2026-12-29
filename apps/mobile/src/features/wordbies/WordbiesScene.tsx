import {
  arrivesAt,
  walkedAt,
  type Wordbie,
  type WordbiesState,
} from "@fluency-arcade/core/features/wordbies/wordbies";
import { type ReactNode, useState } from "react";
import { StyleSheet, View } from "react-native";
import { useTranslations } from "use-intl";

import { useReduceMotion } from "@/lib/useReduceMotion";
import { useScreenSize } from "@/lib/useScreenSize";
import { useWide } from "@/lib/WideScreen";
import { colors } from "@/theme/theme";

import { Graveyard } from "./Graveyard";
import { Knockout, Miss } from "./HeldWordbies";
import { SceneStik } from "./SceneStik";
import { SceneLookContext } from "./useSceneLook";
import { Walker } from "./Walker";
import { PHONE_LOOK, roomOf, type SceneSize, wideLook } from "./wordbiesLayout";

/** Before the scene is measured. */
const NO_SIZE: SceneSize = { width: 0, height: 0 };

/** How a scene of this size is drawn: a phone's way, or on a desktop the website's. */
function useLookAt(): (scene: SceneSize) => typeof PHONE_LOOK {
  const wide = useWide();
  const { width } = useScreenSize();

  return (scene) => (wide ? wideLook(wide.s, width, scene) : PHONE_LOOK);
}

/**
 * The graveyard (round 53, option A): Stik at the left, the Wordbies walking
 * in from the right with their words on paper tags, the ones just
 * knocked out and the ones that just reached Stik. `overlay` sits over it: the countdown or the WAVE
 * band. Everything stops while the run is paused. It takes the board's
 * room left over, so with the keyboard up it shrinks and stays in view, and
 * sends its walk and widest tag (`onRoom`) so Wordbies and tags never
 * overlap on a narrow phone (#1115). A desktop's art grows with it (`wideLook`).
 */
export function WordbiesScene({
  state,
  overlay,
  onRoom,
}: {
  state: WordbiesState;
  overlay: ReactNode;
  onRoom: (room: ReturnType<typeof roomOf>) => void;
}) {
  const wide = useWide() !== null;
  const lookAt = useLookAt();
  const [scene, setScene] = useState<SceneSize | null>(null);
  const look = lookAt(scene ?? NO_SIZE);

  return (
    <SceneLookContext value={look}>
      <View
        onLayout={(e) => {
          const { width, height } = e.nativeEvent.layout;

          setScene({ width, height });
          onRoom(roomOf(lookAt({ width, height }), { width, height }));
        }}
        style={[styles.scene, { minHeight: look.minHeight }]}
      >
        {/* A desktop's waits for its size, which its art is drawn at. */}
        {(scene ?? !wide) && (
          <>
            <Graveyard art={look.art} width={scene?.width ?? 0} />
            <SceneStik state={state} />
          </>
        )}
        {scene && <Walkers state={state} scene={scene} />}
        {overlay}
      </View>
    </SceneLookContext>
  );
}

/** Every Wordbie on screen: a list with its name on a desktop, as on the website. */
function Walkers({ state, scene }: { state: WordbiesState; scene: SceneSize }) {
  const t = useTranslations();
  const wide = useWide() !== null;
  const reduceMotion = useReduceMotion();
  const paused = state.pausedAt !== null;
  // The first to arrive (Hermes has no `toSorted`, and the run's list stays as it is).
  const closest = state.walking.reduce<Wordbie | undefined>(
    (first, w) => (first && arrivesAt(first) <= arrivesAt(w) ? first : w),
    undefined,
  );

  return (
    <View
      {...(wide && {
        role: "list",
        accessibilityLabel: t("wordbies.sceneAria"),
      })}
      pointerEvents="box-none"
      style={styles.walkers}
    >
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
    </View>
  );
}

const styles = StyleSheet.create({
  scene: {
    flex: 1,
    overflow: "hidden",
    backgroundColor: colors.night,
    borderTopWidth: 4,
    borderColor: colors.ink,
  },
  // Over Stik, whose taps still reach him.
  walkers: { ...StyleSheet.absoluteFill, zIndex: 2 },
});
