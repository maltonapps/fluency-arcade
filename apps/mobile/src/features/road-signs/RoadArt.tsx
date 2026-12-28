import type { ReactNode } from "react";
import {
  Animated,
  Image,
  type ImageSourcePropType,
  StyleSheet,
  View,
} from "react-native";

import { stepRange } from "@/lib/pixelSteps";
import { useReduceMotion } from "@/lib/useReduceMotion";
import { useSpriteClock } from "@/lib/useSpriteClock";
import { colors } from "@/theme/theme";

import clouds from "../../../assets/brand/road-signs/clouds.png";
import palms from "../../../assets/brand/road-signs/palms.png";
import sea from "../../../assets/brand/road-signs/sea.png";
import {
  CLOUDS,
  copiesFor,
  DASHES,
  FROM_BOTTOM,
  PALMS,
  SAND,
  SEA,
} from "./roadLayout";

/** One tile side by side across the scene, scrolling left by its width in `steps` jumps over `ms`, unless `still`. */
function Scrolling({
  width,
  period,
  height,
  bottom,
  ms,
  steps,
  still,
  children,
}: {
  width: number;
  period: number;
  height: number;
  bottom: number;
  ms: number;
  steps: number;
  still: boolean;
  children: ReactNode;
}) {
  const reduceMotion = useReduceMotion();
  const clock = useSpriteClock({ ms, still: still || reduceMotion });
  const translateX = clock.interpolate(stepRange(steps, 0, -period));

  return (
    <Animated.View
      style={[styles.row, { bottom, height, transform: [{ translateX }] }]}
    >
      {/* Index keys: the copies are fixed while shown. */}
      {Array.from({ length: copiesFor(width, period) }, (_, i) => (
        <View key={i} style={{ width: period, height }}>
          {children}
        </View>
      ))}
    </Animated.View>
  );
}

/** `Scrolling` for one of the scene's pictures. */
function Picture({
  source,
  size,
  art,
  ...scroll
}: {
  source: ImageSourcePropType;
  size: { width: number; height: number };
  art: number;
  width: number;
  bottom: number;
  ms: number;
  steps: number;
  still: boolean;
}) {
  const box = { width: size.width * art, height: size.height * art };

  return (
    <Scrolling {...scroll} period={box.width} height={box.height}>
      <Image source={source} fadeDuration={0} style={box} />
    </Scrolling>
  );
}

/** A flat strip across the scene with an ink line on top, placed in art pixels. */
function Band({
  color,
  bottom,
  height,
  art,
}: {
  color: string;
  bottom: number;
  height: number;
  art: number;
}) {
  return (
    <View
      style={[
        styles.band,
        {
          bottom: bottom * art,
          height: height * art,
          backgroundColor: color,
          borderTopWidth: art,
        },
      ]}
    />
  );
}

/**
 * The seaside from the back to the front: the clouds, the sea, the sand with
 * its palms, the road with its dashed line, and the kerb. The road runs
 * under the scooter once in `loopMs`, the palms and the sea at half its
 * speed; all of it stands `still` before GO, at the run's end and with
 * Reduce Motion. Game over's strip has no clouds (`sky` false).
 */
export function RoadArt({
  width,
  art,
  loopMs,
  still,
  sky = true,
}: {
  width: number;
  art: number;
  loopMs: number;
  still: boolean;
  sky?: boolean;
}) {
  const scroll = { width, art, still };

  return (
    <>
      {sky && (
        <View style={[styles.row, { top: 4 * art }]}>
          <Picture
            {...scroll}
            source={clouds}
            size={CLOUDS}
            bottom={-CLOUDS.height * art}
            ms={0}
            steps={1}
            still
          />
        </View>
      )}
      <Picture
        {...scroll}
        source={sea}
        size={SEA}
        bottom={FROM_BOTTOM.sea * art}
        ms={(loopMs * 16) / 3}
        steps={16}
      />
      <Band color={SAND} bottom={FROM_BOTTOM.sand} height={12} art={art} />
      <Picture
        {...scroll}
        source={palms}
        size={PALMS}
        bottom={FROM_BOTTOM.palms * art}
        ms={8 * loopMs}
        steps={32}
      />
      <Band
        color={colors.muted}
        bottom={FROM_BOTTOM.road}
        height={30}
        art={art}
      />
      <Scrolling
        width={width}
        period={DASHES * art}
        height={2 * art}
        bottom={FROM_BOTTOM.dashes * art}
        ms={loopMs}
        steps={4}
        still={still}
      >
        <View style={[styles.dash, { width: (DASHES / 2) * art }]} />
      </Scrolling>
      <Band
        color={colors.board}
        bottom={0}
        height={FROM_BOTTOM.road}
        art={art}
      />
    </>
  );
}

const styles = StyleSheet.create({
  row: { position: "absolute", left: 0, flexDirection: "row" },
  band: { position: "absolute", right: 0, left: 0, borderColor: colors.ink },
  dash: { height: "100%", backgroundColor: colors.board },
});
