import type { Tile } from "@fluency-arcade/core/features/level-check/tiles";
import { langText } from "@fluency-arcade/core/game/types";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { LangText } from "@/components/LangText";
import { PixelArt } from "@/components/ui/PixelArt";
import { PixelButton } from "@/components/ui/PixelButton";
import { usePlaySound } from "@/features/sound/usePlaySound";
import { useSettledPress } from "@/lib/useSettledPress";
import { colors, fonts, pixelShadow } from "@/theme/theme";

import { levelStyles } from "./levelStyles";

/** The tick on a tapped tile (board Lv59Kit), on a 6 × 5 pixel grid. */
export const TICK = ["000001", "000010", "100100", "011000", "001000"] as const;

/**
 * A word band (board Lv59BPhone, second screen), a level band or a topic
 * band (#1039) under its `heading`: 15 tiles of its words and made-up words
 * in three columns, each a toggle tapped as known; the count tapped beside
 * NEXT, which ignores a double tap's second press on the next band.
 */
export function BandStep({
  pack,
  heading,
  wordsLabel,
  tiles,
  tapped,
  onToggle,
  onNext,
}: {
  pack: LanguagePack;
  heading: string;
  /** The tile group's accessible name. */
  wordsLabel: string;
  tiles: readonly Tile[];
  /** The ids of the tiles tapped as known. */
  tapped: readonly string[];
  onToggle: (id: string) => void;
  onNext: () => void;
}) {
  const t = useTranslations();
  const playSound = usePlaySound();
  const settled = useSettledPress(wordsLabel);

  return (
    <View style={levelStyles.panel}>
      <Text accessibilityRole="header" style={levelStyles.heading}>
        {heading}
      </Text>
      <Text style={levelStyles.line}>{t("levelCheck.bandLine")}</Text>
      <View accessibilityLabel={wordsLabel} style={styles.grid}>
        {tiles.map((tile) => {
          const on = tapped.includes(tile.id);

          return (
            <Pressable
              key={tile.id}
              accessibilityRole="button"
              aria-selected={on}
              onPress={() => {
                playSound("toggle");
                onToggle(tile.id);
              }}
              style={[styles.tile, on && styles.tileOn]}
            >
              <LangText
                t={langText(pack.meta.target, tile.text)}
                numberOfLines={1}
                adjustsFontSizeToFit
                style={styles.word}
              />
              {on && <PixelArt rows={TICK} px={2} color={colors.ink} />}
            </Pressable>
          );
        })}
      </View>
      <View style={styles.foot}>
        <Text style={styles.count}>
          {t("levelCheck.tapped", { n: tapped.length })}
        </Text>
        <PixelButton
          label={t("levelCheck.next")}
          // Its click only for a press it takes.
          silent
          onPress={settled(() => {
            playSound("click");
            onNext();
          })}
          style={levelStyles.go}
          labelStyle={levelStyles.goLabel}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  tile: {
    // Three to a row: a third of the row, less the gaps.
    width: "31.5%",
    flexGrow: 1,
    height: 50,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingHorizontal: 4,
    backgroundColor: colors.white,
    borderWidth: 3,
    borderColor: colors.line,
  },
  tileOn: {
    backgroundColor: colors.player,
    borderColor: colors.ink,
    boxShadow: pixelShadow(3, colors.ink),
  },
  word: { flexShrink: 1, fontSize: 19, color: colors.ink },
  foot: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  count: {
    fontFamily: fonts.pixel,
    fontSize: 14,
    letterSpacing: 2,
    color: colors.softInk,
  },
});
