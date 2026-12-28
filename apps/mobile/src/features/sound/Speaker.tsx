import { StyleSheet, View } from "react-native";

import { PixelArt } from "@/components/ui/PixelArt";

/** The pixel speaker, the web's 9 × 7: its body, then the waves (on) or a small × (off) beside it. */
const SPEAKER = [
  "000010000",
  "000110000",
  "111110000",
  "111110000",
  "111110000",
  "000110000",
  "000010000",
] as const;
const WAVES = [
  "000000000",
  "000000001",
  "000000101",
  "000000101",
  "000000101",
  "000000001",
  "000000000",
] as const;
const CROSS = [
  "000000000",
  "000000000",
  "000000101",
  "000000010",
  "000000101",
  "000000000",
  "000000000",
] as const;

/**
 * The sound setting's pixel speaker, `px` points a pixel: the body in `color`,
 * the waves in `waveColor` when sound is on, a small × in `color` when off.
 * Decorative; the control around it says what it is.
 */
export function Speaker({
  on,
  color,
  waveColor,
  px = 3,
}: {
  on: boolean;
  color: string;
  waveColor: string;
  px?: number;
}) {
  return (
    <View>
      <PixelArt rows={SPEAKER} px={px} color={color} />
      <View style={StyleSheet.absoluteFill}>
        <PixelArt
          rows={on ? WAVES : CROSS}
          px={px}
          color={on ? waveColor : color}
        />
      </View>
    </View>
  );
}
