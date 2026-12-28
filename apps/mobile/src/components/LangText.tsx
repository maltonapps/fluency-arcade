import type { LangText as LangTextValue } from "@fluency-arcade/core/game/types";
import {
  type StyleProp,
  StyleSheet,
  Text,
  type TextProps,
  type TextStyle,
} from "react-native";

import { langProps } from "@/lib/langProps";
import { wordBreak } from "@/lib/wordBreak";
import { fonts } from "@/theme/theme";

/**
 * Target- or base-language text in the words font, with the language and
 * direction the pack gives it, and a word's reading in small text under it.
 */
export function LangText({
  t,
  style,
  readingStyle,
  ...props
}: {
  t: Pick<LangTextValue, "text" | "lang" | "dir" | "reading" | "wordBreak">;
  style?: StyleProp<TextStyle>;
  readingStyle?: StyleProp<TextStyle>;
} & Omit<TextProps, "style" | "children">) {
  return (
    <Text
      {...langProps(t.lang)}
      style={[styles.words, { writingDirection: t.dir }, wordBreak(t), style]}
      {...props}
    >
      {t.text}
      {t.reading != null && (
        <Text style={[styles.reading, readingStyle]}>
          {"\n"}
          {t.reading}
        </Text>
      )}
    </Text>
  );
}

const styles = StyleSheet.create({
  words: { fontFamily: fonts.words },
  reading: { fontSize: 16 },
});
