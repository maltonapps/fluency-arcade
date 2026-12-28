import type { ScriptTone } from "@fluency-arcade/core/packs/types";
import { useState } from "react";
import { type DimensionValue, StyleSheet, View } from "react-native";

import { colors } from "@/theme/theme";

import { PITCH_STROKE, pitchJoints, pitchStrokes } from "./pitchStrokes";

/** Each tone's colour, tone 1 first (round 71's Chinese boards). */
const TONE_COLORS = [
  colors.playerInk,
  colors.toneRise,
  colors.toneDip,
  colors.rivalInk,
];

/**
 * A tone's pitch line in its own colour (the web's `PitchLine`), `width`
 * of its tile by `height`, drawn as one View per straight part and a dot
 * at each bend: the app has no svg. `tone` is numbered from 1.
 * Decorative: its tile's name says the tone.
 */
export function PitchLine({
  tone,
  pitch,
  width,
  height,
}: {
  tone: number;
  pitch: ScriptTone["pitch"];
  width: DimensionValue;
  height: number;
}) {
  // The box's width in dp, known once laid out: the line stretches with it.
  const [boxWidth, setBoxWidth] = useState(0);
  const color = TONE_COLORS.at(tone - 1);

  return (
    <View
      aria-hidden
      onLayout={(e) => setBoxWidth(e.nativeEvent.layout.width)}
      style={{ width, height }}
    >
      {/* None before layout, when only the strokes' square ends would show, at the left. */}
      {boxWidth > 0 && (
        <>
          {pitchStrokes(pitch, boxWidth, height).map((stroke, i) => (
            <View
              // The strokes are fixed while the line is shown.
              key={i}
              style={[
                styles.stroke,
                {
                  left: stroke.x - stroke.length / 2,
                  top: stroke.y - PITCH_STROKE / 2,
                  width: stroke.length,
                  backgroundColor: color,
                  transform: [{ rotate: `${String(stroke.angle)}rad` }],
                },
              ]}
            />
          ))}
          {pitchJoints(pitch, boxWidth, height).map((joint, i) => (
            <View
              key={`joint${String(i)}`}
              style={[
                styles.joint,
                {
                  left: joint.x - PITCH_STROKE / 2,
                  top: joint.y - PITCH_STROKE / 2,
                  backgroundColor: color,
                },
              ]}
            />
          ))}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  stroke: { position: "absolute", height: PITCH_STROKE },
  joint: {
    position: "absolute",
    width: PITCH_STROKE,
    height: PITCH_STROKE,
    borderRadius: PITCH_STROKE / 2,
  },
});
