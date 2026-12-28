import type { avalancheView } from "@fluency-arcade/core/game/minigames/typing-race/avalancheView";
import { type ReactNode, useState } from "react";
import { Animated, StyleSheet, View } from "react-native";

import { useScreenSize } from "@/lib/useScreenSize";
import { useWide } from "@/lib/WideScreen";

import { CHURN, SKY, SLED_POSES, STIK_BOTTOM, SURGE } from "./avalancheLayout";
import { AvalancheSprite } from "./AvalancheSprite";
import { LeadMeter } from "./LeadMeter";
import { Mountain } from "./Mountain";
import { Edge, Flash, useShake } from "./SceneAlarm";
import { PHONE_ART, waveLeft, wideArt } from "./sceneArt";
import { SceneCalls } from "./SceneCalls";
import { PlusOne, Puff, SpeedLines } from "./SceneFx";
import { SceneArtContext } from "./useSceneArt";

type AvalancheView = ReturnType<typeof avalancheView>;

/** The snow wave with its front at `left`: the front, and two more churning behind it, each a beat apart. */
function Wave({
  left,
  surge,
  still,
}: {
  left: number;
  surge: boolean;
  still: boolean;
}) {
  return (
    <>
      <AvalancheSprite
        sheet="wave"
        x={left - 104}
        bottom={8}
        pose={CHURN}
        delayMs={240}
        still={still}
        zIndex={4}
      />
      <AvalancheSprite
        sheet="wave"
        x={left - 52}
        bottom={8}
        pose={CHURN}
        delayMs={360}
        still={still}
        zIndex={5}
      />
      <AvalancheSprite
        sheet="wave"
        x={left}
        bottom={8}
        pose={surge ? SURGE : CHURN}
        still={still}
        zIndex={6}
      />
    </>
  );
}

/**
 * Avalanche run's scene (round 61 option A, the web's `AvalancheScene` on a
 * phone): the mountain scrolling as Stik sledges, the snow wave behind him
 * at the chase's gap, the flag and STEEPER! at a checkpoint and CAUGHT! when
 * the wave reaches him. Over it: the lead meter, +1 for each word typed
 * right, the streak chip, GO's snow puff, a shake and a red edge while the
 * snow is close, and a white flash on CAUGHT!. `still` before GO, with no
 * lead meter. It takes the height the text leaves, never under 50 art
 * pixels, its art on the bottom edge, so a short scene crops the sky.
 */
export function AvalancheScene({
  view,
  still,
  children,
}: {
  view: AvalancheView;
  still: boolean;
  /** Over the scene: a desktop's countdown. */
  children?: ReactNode;
}) {
  const wide = useWide();
  const [size, setSize] = useState({ width: 0, height: 0 });
  const { height } = size;
  const art = wide ? wideArt(wide.s, size) : PHONE_ART;
  const { stikX } = art;
  const { chase, pose, steeper, popped, pips, danger, word, streak, puff } =
    view;
  const transform = useShake(danger, popped);

  return (
    <SceneArtContext value={art}>
      <View
        onLayout={(e) => {
          const { width, height } = e.nativeEvent.layout;

          setSize({ width, height });
        }}
        style={[styles.scene, { minHeight: 50 * PHONE_ART.art }]}
      >
        <Animated.View
          aria-hidden
          style={[StyleSheet.absoluteFill, { transform }]}
        >
          <Mountain still={still} />
          {steeper > 0 && (
            <AvalancheSprite
              sheet="flag"
              x={stikX + 30}
              bottom={17}
              pose={{ frame: 0, frames: 2, ms: 400 }}
              still={still}
              zIndex={2}
            />
          )}
          <Wave
            left={waveLeft(art, chase.lead)}
            surge={pose === "tumble"}
            still={still}
          />
          {pose === "cheer" && <SpeedLines />}
          {puff && <Puff />}
          <AvalancheSprite
            sheet="stik"
            x={stikX}
            bottom={STIK_BOTTOM}
            pose={SLED_POSES[pose]}
            still={still}
            zIndex={3}
          />
          {word?.right && <PlusOne key={word.key} />}
          {danger && <Edge />}
          {popped && <Flash />}
        </Animated.View>
        {!still && (
          <LeadMeter
            pips={pips}
            danger={danger}
            slip={word?.right === false ? word.key : null}
            height={height}
          />
        )}
        <SceneCalls
          steeper={steeper}
          streak={streak}
          popped={popped}
          height={height}
        />
        {children}
      </View>
    </SceneArtContext>
  );
}

/** Game over's strip, in art pixels tall. */
const STRIP_HEIGHT = 64;

/**
 * Game over's strip over the result: Stik dusted with snow beside the wave
 * that caught him, the only way a run ends (#923).
 */
export function AvalancheStrip() {
  const wide = useWide();
  const { width } = useScreenSize();
  const art = wide ? wideArt(wide.s, { width, height: 0 }) : PHONE_ART;

  return (
    <SceneArtContext value={art}>
      <View
        aria-hidden
        style={[styles.scene, styles.strip, { height: STRIP_HEIGHT * art.art }]}
      >
        <Mountain still />
        <Wave left={wide ? -6 : -20} surge={false} still />
        <AvalancheSprite
          sheet="stik"
          x={wide ? 110 : 60}
          bottom={STIK_BOTTOM}
          pose={SLED_POSES.dusted}
          still
          zIndex={3}
        />
      </View>
    </SceneArtContext>
  );
}

const styles = StyleSheet.create({
  scene: {
    flexGrow: 1,
    flexShrink: 0,
    flexBasis: 0,
    overflow: "hidden",
    backgroundColor: SKY,
  },
  strip: { flexGrow: 0, flexBasis: "auto", minHeight: 0 },
});
