import type { Wordbie } from "@fluency-arcade/core/features/wordbies/wordbies";
import { hintAt } from "@fluency-arcade/core/features/wordbies/wordbiesHints";
import type { LangText as LangTextValue } from "@fluency-arcade/core/game/types";
import { StyleSheet, View } from "react-native";

import { LangText } from "@/components/LangText";
import { colors } from "@/theme/theme";

import {
  HINT,
  hintFont,
  TAG,
  wholeWordFont,
  WORDBIE_SIZE,
} from "./wordbiesLayout";

/**
 * A Wordbie's word on its paper tag, centred over it at `bottom`: edged red
 * on the one closest to Stik, teal once knocked out, red once it reached
 * Stik. `hint` is the answer filling in under a walking Wordbie's word.
 * Its text doesn't grow with the phone's text size: at its own size a long
 * word already fills the widest tag the scene has room for, and one that
 * doesn't fit gets smaller type (`wholeWordFont`).
 */
export function Tag({
  t,
  hint,
  bottom,
  tone,
}: {
  t: LangTextValue;
  hint?: LangTextValue | null;
  bottom: number;
  tone: "plain" | "closest" | "hit" | "miss";
}) {
  const font = hint ? hintFont(hint.text) : HINT.font;
  const wordFont = wholeWordFont(t.text, TAG.font);

  return (
    <View pointerEvents="none" style={[styles.tagSlot, { bottom }]}>
      <View
        style={[
          styles.tag,
          tone === "closest" && styles.tagClosest,
          tone === "hit" && styles.tagHit,
          tone === "miss" && styles.tagMiss,
        ]}
      >
        <LangText
          t={t}
          allowFontScaling={false}
          style={[
            styles.tagText,
            { fontSize: wordFont },
            tone === "miss" && styles.tagTextMiss,
          ]}
          readingStyle={
            t.reading != null && {
              fontSize: wholeWordFont(t.reading, TAG.readingFont),
            }
          }
        />
        {hint && (
          <LangText
            t={hint}
            allowFontScaling={false}
            numberOfLines={1}
            style={[
              styles.tagText,
              styles.hint,
              { fontSize: font, letterSpacing: HINT.spacing * font },
            ]}
          />
        )}
      </View>
    </View>
  );
}

/** The answer a walking Wordbie's tag shows at `at`, a `_` for each letter still hidden; null before its first letter. */
export function tagHint(wordbie: Wordbie, at: number): LangTextValue | null {
  const text = hintAt(wordbie, at);
  const { lang, dir } = wordbie.round.reveal;

  return text === null ? null : { text, lang, dir };
}

const styles = StyleSheet.create({
  // As wide as the widest tag, centred on the Wordbie, so the tag centres in it.
  tagSlot: {
    position: "absolute",
    left: (WORDBIE_SIZE.width - TAG.maxWidth) / 2,
    width: TAG.maxWidth,
    alignItems: "center",
  },
  tag: {
    paddingHorizontal: TAG.padX,
    paddingVertical: TAG.padY,
    backgroundColor: colors.board,
    borderWidth: TAG.edge,
    borderColor: colors.night,
    boxShadow: `4px 4px 0 ${colors.night}`,
  },
  tagClosest: { borderColor: colors.rivalInk },
  tagHit: { backgroundColor: colors.player },
  // Game over's miss colour.
  tagMiss: { backgroundColor: colors.wrongInk },
  tagTextMiss: { color: colors.board },
  hint: { lineHeight: HINT.lineHeight },
  tagText: {
    lineHeight: Math.round(TAG.font * 1.15),
    color: colors.ink,
    textAlign: "center",
  },
});
