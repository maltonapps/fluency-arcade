import { SCRIPT_LESSON } from "@fluency-arcade/core/config/game";
import type { AskedScript } from "@fluency-arcade/core/features/level-check/levelCheck";
import type {
  LanguageInfo,
  ScriptLetter,
} from "@fluency-arcade/core/packs/types";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { LangText } from "@/components/LangText";
import { useWide } from "@/lib/WideScreen";
import { colors } from "@/theme/theme";

import { tileStyles, wideTile } from "./tileStyles";

/** A letter's square. */
const LETTER = 32;

/**
 * The script lesson's tile on the topics screen (the web's `ScriptTile`,
 * #1343), first and across the whole row: the lesson's own name over its
 * first letters, whose room is kept until they are loaded. No count: nothing
 * is kept of the script lesson.
 */
export function ScriptTile({
  script,
  letters,
  language,
  onPress,
}: {
  script: AskedScript;
  /** Empty until loaded. */
  letters: readonly ScriptLetter[];
  language: LanguageInfo;
  onPress: () => void;
}) {
  const t = useTranslations();
  const wide = useWide();
  const name = t(`script.${script}.title`);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={name}
      onPress={onPress}
      style={({ pressed, hovered }) => [
        tileStyles.tile,
        wide && [
          wideTile.tile,
          wide.upright && wideTile.upright,
          hovered && wideTile.hover,
        ],
        styles.tile,
        pressed && tileStyles.pressed,
      ]}
    >
      <Text style={[tileStyles.name, wide && wideTile.name]}>{name}</Text>
      <View style={styles.letters}>
        {letters.slice(0, SCRIPT_LESSON.tileSample).map((l) => (
          <View key={l.letter} style={styles.square}>
            <LangText
              t={{ text: l.letter, lang: language.code, dir: language.dir }}
              maxFontSizeMultiplier={1}
              style={styles.letter}
            />
          </View>
        ))}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tile: { width: "100%" },
  letters: { flexDirection: "row", gap: 6, minHeight: LETTER },
  square: {
    alignItems: "center",
    justifyContent: "center",
    width: LETTER,
    height: LETTER,
    backgroundColor: colors.squareFaint,
  },
  letter: { fontSize: 18, color: colors.board },
});
