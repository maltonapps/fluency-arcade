import type { AskedScript } from "@fluency-arcade/core/features/level-check/levelCheck";
import type {
  LanguageInfo,
  ScriptLetter,
} from "@fluency-arcade/core/packs/types";
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { PixelButton } from "@/components/ui/PixelButton";
import { useScreenSize } from "@/lib/useScreenSize";

import { lessonStyles, SCREEN_SIDES } from "./lessonStyles";
import { LetterTile } from "./LetterTile";

/** A letter tile's width at most, and the gap between tiles (round 71's sliders). */
const TILE = 96;
const TILE_GAP = 16;

/**
 * MEET n LETTERS (the web's `MeetStep`): the group's letters as tiles on
 * one row, each 96 wide at most and shrunk so they all fit the phone's
 * width, the first picked. Tapping a tile picks it and says it (tapping the
 * picked tile again says it again). With no voice the tiles stay silent,
 * with no speaker mark.
 */
export function MeetStep({
  script,
  letters,
  language,
  canSay,
  onSay,
  onPractise,
}: {
  script: AskedScript;
  letters: readonly ScriptLetter[];
  language: LanguageInfo;
  canSay: boolean;
  onSay: (text: string) => void;
  onPractise: () => void;
}) {
  const t = useTranslations();
  const { width } = useScreenSize();
  const [picked, setPicked] = useState(letters.at(0)?.letter);
  const count = letters.length;
  // The tiles and their gaps fit the screen, with room for the last one's shadow.
  const size = Math.min(
    TILE,
    (width - SCREEN_SIDES - (count - 1) * TILE_GAP - 8) / count,
  );

  return (
    <>
      <Text accessibilityRole="header" style={lessonStyles.heading}>
        {t(`script.${script}.meet`, { n: count })}
      </Text>
      <View accessibilityLabel={t("script.meetLabel")} style={styles.tiles}>
        {letters.map((letter) => (
          <LetterTile
            key={letter.letter}
            letter={letter}
            size={size}
            on={letter.letter === picked}
            language={language}
            canSay={canSay}
            onPress={() => {
              setPicked(letter.letter);
              onSay(letter.say);
            }}
          />
        ))}
      </View>
      <PixelButton
        label={t("script.practise")}
        onPress={onPractise}
        style={lessonStyles.practise}
        labelStyle={lessonStyles.practiseLabel}
      />
    </>
  );
}

const styles = StyleSheet.create({
  tiles: { flexDirection: "row", gap: TILE_GAP, justifyContent: "center" },
});
