import { isSpoken } from "@fluency-arcade/core/features/arcade/arcadeGames";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { PixelArt } from "@/components/ui/PixelArt";
import { useSettings } from "@/features/settings/SettingsProvider";
import type { AppArcadeGame } from "@/game/minigames/mobileMinigames";
import { useKey } from "@/lib/useKey";
import { colors, fonts, pixelShadow, wideShadow } from "@/theme/theme";

import { cardText, tileLabel } from "./arcadeCards";
import { GameArt } from "./GameArt";
import { TileBest } from "./TileBest";
import { TileKey } from "./TileKey";
import {
  nameSize,
  TILE,
  TILE_TEXT_MAX_SCALE,
  type TileSizes,
} from "./tileSizes";

/** The web's `HeadphonesIcon` as rows: `1` is a pixel. */
const HEADPHONES_ROWS = [
  "000011110000",
  "001100001100",
  "010000000010",
  "100000000001",
  "100000000001",
  "100000000001",
  "111000000111",
  "111000000111",
  "111000000111",
  "111000000111",
] as const;

/**
 * One game's tile on the ARCADE list (#1331, round 76, A): its whole
 * picture, its name, then the difficulty its ready screen has and an
 * account's BEST, with a spoken game's headphones as a badge on its corner.
 * `note` (no voice for the language) dims it and is read out with its line.
 * Without `onPress` it opens nothing. On a desktop it has the website's
 * look, with the number key that opens it on its corner.
 */
export function ArcadeCard({
  game,
  number,
  best,
  note,
  sizes,
  onPress,
}: {
  game: AppArcadeGame;
  /** Its place in the list, from 1. */
  number: number;
  /** Undefined until it loads, or if it can't be read. */
  best?: number;
  note: string | null;
  sizes: TileSizes;
  onPress?: () => void;
}) {
  const t = useTranslations();
  const difficulty = useSettings().difficultyFor(game);
  const [name] = cardText(t, game);
  const off = note != null;
  const { desktop } = sizes;

  useKey(String(number), () => onPress?.(), desktop && onPress !== undefined);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={tileLabel(t, game, { difficulty, best, note })}
      disabled={onPress === undefined}
      onPress={onPress}
      style={({ pressed, hovered }) => [
        styles.card,
        desktop && styles.wide,
        { width: sizes.tile },
        off && styles.off,
        hovered && (desktop ? styles.wideHover : styles.hover),
        pressed && styles.pressed,
      ]}
    >
      {({ hovered }) => (
        <>
          <GameArt game={game} sizes={sizes} />
          <Text
            maxFontSizeMultiplier={TILE_TEXT_MAX_SCALE}
            style={[
              styles.name,
              {
                fontSize: nameSize(name, sizes),
                letterSpacing: sizes.name.track,
              },
            ]}
          >
            {name.toUpperCase()}
          </Text>
          <View style={[styles.foot, sizes.stacked && styles.footStacked]}>
            <Text
              maxFontSizeMultiplier={TILE_TEXT_MAX_SCALE}
              style={[styles.difficulty, desktop && styles.wideDifficulty]}
            >
              {t(`difficulty.names.${difficulty}`)}
            </Text>
            <TileBest
              game={game}
              best={off ? undefined : best}
              inline={sizes.bestInline}
              desktop={desktop}
            />
          </View>
          {isSpoken(game) && (
            <View style={[styles.spoken, desktop && styles.wideSpoken]}>
              <PixelArt rows={HEADPHONES_ROWS} px={2} color={colors.line} />
            </View>
          )}
          {desktop && <TileKey number={number} hovered={hovered} />}
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: 6,
    padding: TILE.padding,
    backgroundColor: colors.tile,
    borderWidth: TILE.border,
    borderColor: colors.tileEdge,
    boxShadow: pixelShadow(4, colors.tileShadow),
  },
  hover: {
    borderColor: colors.accent,
    boxShadow: pixelShadow(4, colors.tileShadowHover),
  },
  // The website's desktop tile.
  wide: {
    gap: 8,
    padding: 10,
    borderWidth: 4,
    ...wideShadow(10, colors.tileShadow),
  },
  wideHover: {
    borderColor: colors.accent,
    boxShadow: pixelShadow(10, colors.tileShadowHover),
  },
  wideDifficulty: {
    paddingVertical: 4,
    paddingHorizontal: 8,
    letterSpacing: 1,
  },
  wideSpoken: { top: -14, right: -14 },
  // No voice: dimmed, in place.
  off: { opacity: 0.55 },
  // Pressed in: the tile moves onto its shadow.
  pressed: {
    borderColor: colors.accent,
    transform: [{ translateX: 2 }, { translateY: 2 }],
  },
  // Takes a taller row's spare height, so the row's difficulties are level.
  name: {
    flexGrow: 1,
    fontFamily: fonts.pixelBold,
    color: colors.board,
  },
  foot: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    gap: 10,
  },
  footStacked: {
    flexDirection: "column",
    alignItems: "stretch",
    gap: 6,
  },
  difficulty: {
    alignSelf: "flex-start",
    paddingVertical: 3,
    paddingHorizontal: 6,
    fontFamily: fonts.pixel,
    fontSize: 12,
    color: colors.line,
    borderWidth: 2,
    borderColor: colors.tileEdge,
  },
  spoken: {
    position: "absolute",
    top: -7 - TILE.border,
    right: -7 - TILE.border,
    paddingVertical: 3,
    paddingHorizontal: 4,
    backgroundColor: colors.night,
    borderWidth: 2,
    borderColor: colors.tileEdge,
  },
});
