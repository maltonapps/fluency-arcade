import type { RoadSignsState } from "@fluency-arcade/core/features/road-signs/roadSigns";
import type { PackShell } from "@fluency-arcade/core/packs/types";
import { PixelRatio, StyleSheet, View } from "react-native";

import { Zoomed } from "@/components/Zoomed";
import { Countdown } from "@/features/duel/Countdown";
import { FeedbackBand } from "@/features/duel/FeedbackBand";
import { SceneCountdown } from "@/game/minigames/typing-race/SceneCountdown";
import { useWide } from "@/lib/WideScreen";

import { Rider } from "./Rider";
import { RoadArt } from "./RoadArt";
import { LaneFlash, SpeedLines } from "./RoadFx";
import {
  FROM_BOTTOM,
  rideOf,
  roadLook,
  roadLoopMs,
  SCENE_MIN,
} from "./roadLayout";
import { DECORATION, SCENE_BOX, useSceneSize } from "./sceneBox";
import { OutcomeCard, SignTimeChip } from "./SceneCards";
import { BlankSign, PassingSign } from "./Sign";

/**
 * The seaside road (#1318, the web's `RoadScene` on a phone): sky and
 * clouds, the sea, sand with palms, the road and its kerb, Stik on his
 * scooter a third of the way along, and the sign in the middle. The road
 * runs from GO, faster as the sign time shortens. A picture, but for the
 * sign, the card, the sign time's chip and the STAGE band.
 */
export function RoadScene({
  state,
  showing,
  pack,
}: {
  state: RoadSignsState;
  /** Goes up when a sign is shown again, having passed in the background. */
  showing: number;
  pack: PackShell;
}) {
  const { size, onLayout } = useSceneSize();
  const { phase, outcome, count } = state;
  const wide = useWide();

  return (
    <View style={styles.scene} onLayout={onLayout}>
      {size && <Stage state={state} showing={showing} size={size} />}
      {/* From the countdown on: the ready screen's START and chips have that corner. */}
      {phase !== "idle" && <SignTimeChip ms={state.signMs} />}
      {size && (
        <OutcomeCard
          state={state}
          bottom={
            FROM_BOTTOM.board * roadLook(size, wide, PixelRatio.get()).art
          }
        />
      )}
      {phase === "countdown" && wide && <SceneCountdown count={count} />}
      {phase === "countdown" && !wide && (
        <View pointerEvents="none" style={styles.countdown}>
          <Countdown count={count} />
        </View>
      )}
      {/* The card names a right or wrong sign; the band is for the stage it clears. */}
      <Zoomed style={styles.bandRow}>
        <FeedbackBand
          state={outcome?.stageCleared ? state : { ...state, outcome: null }}
          pack={pack}
        />
      </Zoomed>
    </View>
  );
}

/** The scene's art, the sign that is up and Stik. */
function Stage({
  state,
  showing,
  size,
}: {
  state: RoadSignsState;
  showing: number;
  size: { width: number; height: number };
}) {
  const { phase, outcome, step, turn, round, signMs, fxKey } = state;
  const { width } = size;
  const { art, s } = roadLook(size, useWide(), PixelRatio.get());
  const waiting = phase === "idle" || phase === "countdown";
  const resolving = phase === "resolving" && outcome != null;

  return (
    <>
      <View {...DECORATION} style={StyleSheet.absoluteFill}>
        <RoadArt
          width={width}
          art={art}
          loopMs={roadLoopMs(signMs, state.difficulty)}
          // The road stands still before GO and once the last heart has broken.
          still={waiting || outcome?.gameOver === true}
        />
        {resolving && outcome.loser === "rival" && (
          <LaneFlash key={fxKey} art={art} />
        )}
        {resolving && outcome.stageCleared && (
          <SpeedLines width={width} art={art} />
        )}
        {waiting && <BlankSign art={art} s={s} />}
      </View>
      {phase === "playing" && step === "sign" && (
        <PassingSign
          key={`${String(state.rounds.length)}-${String(turn)}-${String(showing)}`}
          word={round.prompt}
          second={turn > 0}
          signMs={signMs}
          {...size}
          art={art}
          s={s}
        />
      )}
      <View
        {...DECORATION}
        pointerEvents="none"
        style={StyleSheet.absoluteFill}
      >
        <Rider ride={rideOf(state)} fxKey={fxKey} width={width} art={art} />
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  // As tall as the scene at least: a short screen scrolls, never cuts the sign off.
  scene: {
    ...SCENE_BOX,
    flexGrow: 1,
    flexShrink: 0,
    flexBasis: 0,
    minHeight: SCENE_MIN,
  },
  // On a desktop, the scene's bottom edge: the band is placed from it.
  bandRow: { position: "absolute", right: 0, bottom: 0, left: 0, height: 0 },
  countdown: {
    ...StyleSheet.absoluteFill,
    alignItems: "center",
    justifyContent: "center",
  },
});
