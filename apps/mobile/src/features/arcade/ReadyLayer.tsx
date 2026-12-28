import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";

import { FitsHeight } from "@/components/FitsHeight";
import { Zoomed } from "@/components/Zoomed";
import { StartButton } from "@/features/duel/StartButton";
import { useWide } from "@/lib/WideScreen";
import { READY_INSET } from "@/theme/theme";

/**
 * An arcade game's ready screen (#881, the web's #859, boards Rd65AU*Phone):
 * START and its row (`settings`, the game's `ReadyChips`) in one layer over
 * the board, inset by the tallest HUD band and the tallest answer area of
 * the arcade games, with room above and below in a 1 : 4 ratio, so START
 * sits about a fifth of the way down the scene, in the same spot in each.
 * On a desktop both get smaller as the layer gets shorter, clear of the characters on the ground.
 * A child of `DuelFrame`, laid over the board's own parts.
 */
export function ReadyLayer({
  onStart,
  settings,
}: {
  onStart: () => void;
  settings: ReactNode;
}) {
  const wide = useWide();
  // The website's desktop insets, its Avalanche's tallest parts.
  const inset = wide && {
    top: (wide.upright ? 110 : 80) * wide.s,
    bottom: (wide.upright ? 195 : 143) * wide.s,
  };

  return (
    <FitsHeight pointerEvents="box-none" style={[styles.layer, inset]}>
      <View style={styles.above} />
      <View style={styles.ready}>
        <Zoomed fits style={styles.wideReady}>
          <StartButton onPress={onStart} />
          {settings}
        </Zoomed>
      </View>
      <View style={styles.below} />
    </FitsHeight>
  );
}

const styles = StyleSheet.create({
  layer: {
    position: "absolute",
    top: READY_INSET.top,
    right: 0,
    bottom: READY_INSET.bottom,
    left: 0,
    // Over the scene and its walkers.
    zIndex: 5,
  },
  above: { flex: 1 },
  below: { flex: 4 },
  // Room between START and the row under it.
  ready: { alignItems: "center", gap: 22 },
  wideReady: { alignItems: "center", gap: 16 },
});
