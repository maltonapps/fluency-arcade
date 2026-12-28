import { StyleSheet, View } from "react-native";

import { ListenIcon } from "@/game/minigames/listening/ListenIcon";
import { colors } from "@/theme/theme";

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

/**
 * The speaker mark in a tile's corner: the letter can be heard. On a tile
 * shrunk for a phone it gets smaller and moves into the corner, clear of
 * the letter (the web's `.speaker`, #1044). `size` is the tile's width
 * (96 for the drilled letter). Decorative: the tile's name says it.
 */
export function SpeakerMark({ size }: { size: number }) {
  const width = clamp((size - 40) * 0.25, 5, 14);

  return (
    <View
      aria-hidden
      style={[
        styles.speaker,
        {
          top: clamp((size - 60) * 0.14, 1, 5),
          right: clamp((size - 60) * 0.17, 1, 6),
        },
      ]}
    >
      <ListenIcon saying px={width / 16} color={colors.ink} />
    </View>
  );
}

const styles = StyleSheet.create({
  speaker: { position: "absolute", opacity: 0.6 },
});
