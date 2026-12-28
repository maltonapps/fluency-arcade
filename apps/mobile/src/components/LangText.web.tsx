import type { LangText as LangTextValue } from "@fluency-arcade/core/game/types";
import {
  type StyleProp,
  StyleSheet,
  Text,
  type TextProps,
  type TextStyle,
} from "react-native";

import { langProps } from "@/lib/langProps";
import { useWide } from "@/lib/WideScreen";
import { wordBreak } from "@/lib/wordBreak";
import { fonts } from "@/theme/theme";

/**
 * The phone's `LangText` in a browser. On a desktop layout a reading is the
 * browser's own ruby, close under its word at the website's size, whatever
 * `readingStyle` says; at phone width it is a line of its own, as on a phone.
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
  const wide = useWide() !== null;

  return (
    <Text
      {...langProps(t.lang)}
      style={[styles.words, { writingDirection: t.dir }, wordBreak(t), style]}
      {...props}
    >
      {wide && t.reading != null ? (
        <ruby style={RUBY}>
          {t.text}
          <rt style={READING}>{t.reading}</rt>
        </ruby>
      ) : (
        <>
          {t.text}
          {t.reading != null && (
            <Text style={[styles.reading, readingStyle]}>
              {"\n"}
              {t.reading}
            </Text>
          )}
        </>
      )}
    </Text>
  );
}

/** The website's (`packages/web-ui/src/components/reading.module.css`). */
const RUBY = { rubyPosition: "under", rubyAlign: "center" } as const;
const READING = {
  fontSize: "max(0.42em, 11px)",
  lineHeight: 1.3,
  opacity: 0.85,
};

const styles = StyleSheet.create({
  words: { fontFamily: fonts.words },
  reading: { fontSize: 16 },
});
