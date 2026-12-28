import { TICK_ROWS } from "@fluency-arcade/core/config/pixelArt";
import type { SCENE_ICONS } from "@fluency-arcade/core/packs/schema";
import { StyleSheet, View } from "react-native";

import { PixelArt } from "@/components/ui/PixelArt";

import { SCENE_ROWS, type TwoTone } from "./sceneRows";

/** STORY's speech bubble on the hub, its three dots in the card's ink. */
const STORY_ROWS: TwoTone = [
  ["1111111", "1111111", "1111111", "1111111", "1111111", "0110000", "0100000"],
  ["0000000", "0000000", "0101010", "0000000", "0000000", "0000000", "0000000"],
];

/** PAUSE's two bars and PLAY's triangle, the web's. */
const PAUSE_ROWS = Array.from({ length: 7 }, () => "110011");
const PLAY_ROWS = ["1000", "1100", "1110", "1111", "1110", "1100", "1000"];

/** The arrow on NEXT, PREVIOUS and the like. */
const ARROW_ROWS = {
  next: ["1000", "0100", "0010", "0001", "0010", "0100", "1000"],
  previous: ["0001", "0010", "0100", "1000", "0100", "0010", "0001"],
} as const;

function TwoToneArt({
  rows,
  px,
  color,
  detail,
}: {
  rows: TwoTone;
  px: number;
  color: string;
  detail: string;
}) {
  return (
    <View>
      <PixelArt rows={rows[0]} px={px} color={color} />
      <View style={StyleSheet.absoluteFill}>
        <PixelArt rows={rows[1]} px={px} color={detail} />
      </View>
    </View>
  );
}

/** A scene's pixel icon: its shape in `color`, its detail in `detail`. */
export function SceneIcon({
  icon,
  px,
  color,
  detail,
}: {
  icon: (typeof SCENE_ICONS)[number];
  px: number;
  color: string;
  detail: string;
}) {
  return (
    <TwoToneArt rows={SCENE_ROWS[icon]} px={px} color={color} detail={detail} />
  );
}

/** STORY's speech bubble. */
export function StoryIcon({
  color,
  detail,
}: {
  color: string;
  detail: string;
}) {
  return <TwoToneArt rows={STORY_ROWS} px={6} color={color} detail={detail} />;
}

/** A tick: a cleared scene's chip, a step opened. */
export const CheckIcon = ({ color }: { color: string }) => (
  <PixelArt rows={TICK_ROWS} px={2} color={color} />
);

/** PAUSE's two bars while playing; PLAY's triangle once paused. */
export const PauseGlyph = ({
  playing,
  color,
}: {
  playing: boolean;
  color: string;
}) => <PixelArt rows={playing ? PAUSE_ROWS : PLAY_ROWS} px={2} color={color} />;

/** The play mark on a scene's PLAY chip. */
export const PlayMark = ({ color }: { color: string }) => (
  <PixelArt rows={PLAY_ROWS} px={2} color={color} />
);

/** An arrow, to the next or the previous. */
export const ArrowIcon = ({
  to,
  color,
}: {
  to: keyof typeof ARROW_ROWS;
  color: string;
}) => <PixelArt rows={ARROW_ROWS[to]} px={2} color={color} />;
