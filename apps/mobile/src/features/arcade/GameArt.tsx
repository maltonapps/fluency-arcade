import { Image, StyleSheet, View } from "react-native";

import type { AppArcadeGame } from "@/game/minigames/mobileMinigames";
import { BORDER, colors } from "@/theme/theme";

import danceOff from "../../../assets/brand/arcade/dance-off.png";
import numbers from "../../../assets/brand/arcade/numbers.png";
import redPen from "../../../assets/brand/arcade/red-pen.png";
import roadSigns from "../../../assets/brand/arcade/road-signs.png";
import typingRace from "../../../assets/brand/arcade/typing-race.png";
import wordbies from "../../../assets/brand/arcade/wordbies.png";
import { TILE, type TileSizes } from "./tileSizes";

/**
 * Each game's scene from the web's card art (`apps/web/public/brand/arcade/
 * cards.png`, 128 × 72 art pixels each), scaled up in whole pixels for each
 * screen density so it stays sharp.
 */
const ART = {
  wordbies,
  "typing-race": typingRace,
  listening: danceOff,
  numbers,
  "red-pen": redPen,
  "road-signs": roadSigns,
} satisfies Record<AppArcadeGame, number>;

/**
 * An ARCADE tile's picture (#1331): the game's whole scene at the size
 * `tileSizes` gives it, in the middle of a dark screen as wide as the tile's
 * room, which takes up what whole device pixels leave over.
 */
export function GameArt({
  game,
  sizes: { art, room, desktop },
}: {
  game: AppArcadeGame;
  sizes: TileSizes;
}) {
  return (
    <View
      aria-hidden
      style={[styles.screen, desktop && styles.wide, { width: room }]}
    >
      <Image source={ART[game]} fadeDuration={0} style={art} />
    </View>
  );
}

const styles = StyleSheet.create({
  // An outline, not a border: it lies in the tile's padding, so the picture keeps the room.
  screen: {
    alignItems: "center",
    justifyContent: "center",
    aspectRatio: 128 / 72,
    backgroundColor: colors.night,
    outlineStyle: "solid",
    outlineWidth: TILE.border,
    outlineColor: colors.night,
  },
  wide: { outlineWidth: BORDER },
});
