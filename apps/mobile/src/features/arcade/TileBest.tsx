import { StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import type { AppArcadeGame } from "@/game/minigames/mobileMinigames";
import { colors, fonts } from "@/theme/theme";

import { bestPlate } from "./arcadeCards";
import { TILE_TEXT_MAX_SCALE } from "./tileSizes";

/**
 * An ARCADE tile's BEST: its number over its label at the right, or on one
 * line with it (`inline`). Unseen until the best loads, if it can't be read
 * and on a dimmed tile, so its room is kept and nothing moves (#1331).
 */
export function TileBest({
  game,
  best,
  inline,
  desktop,
}: {
  game: AppArcadeGame;
  best: number | undefined;
  inline: boolean;
  /** The website's desktop type. */
  desktop: boolean;
}) {
  const t = useTranslations();
  const plate = bestPlate(game, best ?? 0);

  return (
    <View
      style={[
        styles.best,
        inline && styles.inline,
        best === undefined && styles.unseen,
      ]}
    >
      <Text
        maxFontSizeMultiplier={TILE_TEXT_MAX_SCALE}
        style={[styles.score, desktop && styles.wideScore]}
      >
        {plate.score}
      </Text>
      <Text
        maxFontSizeMultiplier={TILE_TEXT_MAX_SCALE}
        style={[styles.label, desktop && styles.wideLabel]}
      >
        {t(plate.wpm ? "arcadePage.bestUnit" : "arcadePage.best")}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  best: { alignItems: "flex-end", gap: 2 },
  inline: {
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "flex-end",
    gap: 6,
  },
  unseen: { opacity: 0 },
  score: {
    fontFamily: fonts.pixelBold,
    fontSize: 15,
    lineHeight: 15,
    letterSpacing: 1,
    color: colors.board,
  },
  wideScore: { fontSize: 16, lineHeight: 16, letterSpacing: 2 },
  wideLabel: { fontSize: 10, lineHeight: 10, letterSpacing: 1 },
  label: {
    fontFamily: fonts.pixel,
    fontSize: 12,
    lineHeight: 12,
    color: colors.line,
  },
});
