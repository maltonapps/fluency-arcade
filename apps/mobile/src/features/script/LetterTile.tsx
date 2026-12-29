import type {
  LanguageInfo,
  ScriptLetter,
} from "@fluency-arcade/core/packs/types";
import { Pressable, StyleSheet, Text } from "react-native";
import { useTranslations } from "use-intl";

import { LangText } from "@/components/LangText";
import { useLevelWide } from "@/features/level-check/levelStyles";
import { pressedProps } from "@/lib/ariaProps";
import { BORDER, colors, fonts, pixelShadow } from "@/theme/theme";

import { SpeakerMark } from "./SpeakerMark";

/**
 * One of MEET's letter tiles, `size` wide and a quarter taller: the letter
 * big, its sound under it (and its meaning, for characters, #1045, the tile
 * growing to hold it), the speaker mark where it can be heard, and a gold
 * edge while `on`.
 */
export function LetterTile({
  letter,
  size,
  on,
  language,
  canSay,
  onPress,
}: {
  letter: ScriptLetter;
  size: number;
  on: boolean;
  language: LanguageInfo;
  canSay: boolean;
  onPress: () => void;
}) {
  const t = useTranslations();
  const wide = useLevelWide() !== null;

  return (
    <Pressable
      accessibilityRole="button"
      {...pressedProps(on)}
      accessibilityLabel={
        letter.meaning == null
          ? t("script.letter", { letter: letter.letter, sound: letter.sound })
          : t("script.character", {
              letter: letter.letter,
              sound: letter.sound,
              meaning: letter.meaning,
            })
      }
      onPress={onPress}
      style={[
        styles.tile,
        { width: size },
        letter.meaning == null
          ? { height: size * 1.25 }
          : [styles.tall, { minHeight: size * 1.25 }],
        on && styles.on,
      ]}
    >
      {canSay && <SpeakerMark size={size} />}
      <LangText
        t={{ text: letter.letter, lang: language.code, dir: language.dir }}
        style={[
          styles.letter,
          { fontSize: size * 0.5 },
          wide && { lineHeight: size * 0.5 },
        ]}
      />
      <Text
        numberOfLines={1}
        style={[
          letter.meaning == null ? styles.sound : styles.reading,
          { fontSize: size * 0.17 + 4 },
        ]}
      >
        {letter.sound}
      </Text>
      {letter.meaning != null && (
        <Text
          style={[styles.meaning, { fontSize: Math.max(8, size * 0.13 + 2) }]}
        >
          {letter.meaning}
        </Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tile: {
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    backgroundColor: colors.board,
    borderWidth: BORDER,
    borderColor: colors.ink,
    boxShadow: pixelShadow(6),
  },
  tall: { paddingVertical: 6 },
  on: { borderColor: colors.accent, boxShadow: pixelShadow(6, colors.accent) },
  letter: { color: colors.ink },
  sound: { fontFamily: fonts.pixel, color: colors.muted, letterSpacing: 1 },
  // A character's pinyin is a target-language reading: the words font.
  reading: { fontFamily: fonts.words, color: colors.muted },
  meaning: {
    fontFamily: fonts.words,
    color: colors.muted,
    textAlign: "center",
  },
});
