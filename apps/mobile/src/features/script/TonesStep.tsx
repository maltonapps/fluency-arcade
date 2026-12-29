import type {
  LanguageInfo,
  ScriptTone,
} from "@fluency-arcade/core/packs/types";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { LangText } from "@/components/LangText";
import { useLevelWide } from "@/features/level-check/levelStyles";
import { groupProps, pressedProps } from "@/lib/ariaProps";
import { BORDER, colors, fonts, pixelShadow } from "@/theme/theme";

import { LessonHeading } from "./LessonParts";
import { wideBox } from "./lessonStyles";
import { PitchLine } from "./PitchLine";
import { PractiseButton } from "./PractiseButton";
import { SpeakerMark } from "./SpeakerMark";

/** The four tiles' row at its widest on a desktop. */
const WIDE_TONES = 780;

/**
 * FOUR TONES (the web's `TonesStep`, board zh-A-tones at phone size): each
 * tone as a tile, two by two, TONE n over its pitch line, its syllable, and
 * the syllable's letter and meaning, the first picked. Tapping a tile picks
 * it and says its letter; with no voice they stay silent, with no speaker
 * mark. PRACTISE opens the tone drill. On a desktop the four are on a row.
 */
export function TonesStep({
  tones,
  language,
  canSay,
  onSay,
  onPractise,
}: {
  tones: readonly ScriptTone[];
  language: LanguageInfo;
  canSay: boolean;
  onSay: (text: string) => void;
  onPractise: () => void;
}) {
  const t = useTranslations();
  const wide = useLevelWide();
  const [picked, setPicked] = useState(0);

  return (
    <>
      <LessonHeading>
        {t("script.tonesHeading", { n: tones.length })}
      </LessonHeading>
      <View
        {...groupProps(t("script.tonesLabel"))}
        style={[styles.tones, wide && wideBox(wide, WIDE_TONES)]}
      >
        {tones.map((tone, i) => (
          <Pressable
            key={tone.syllable}
            accessibilityRole="button"
            {...pressedProps(i === picked)}
            accessibilityLabel={t("script.toneLabel", {
              n: i + 1,
              syllable: tone.syllable,
              example: tone.example,
              meaning: tone.meaning,
            })}
            onPress={() => {
              setPicked(i);
              onSay(tone.example);
            }}
            style={[
              styles.tile,
              wide && styles.wideTile,
              i === picked && styles.on,
            ]}
          >
            {canSay && <SpeakerMark size={96} />}
            <Text style={styles.name}>{t("script.tone", { n: i + 1 })}</Text>
            <PitchLine
              tone={i + 1}
              pitch={tone.pitch}
              width="70%"
              height={40}
            />
            <LangText
              t={{
                text: tone.syllable,
                lang: language.code,
                dir: language.dir,
              }}
              style={[styles.syllable, wide && styles.wideSyllable]}
            />
            <Text style={styles.example}>
              <LangText
                t={{
                  text: tone.example,
                  lang: language.code,
                  dir: language.dir,
                }}
              />{" "}
              · {tone.meaning}
            </Text>
          </Pressable>
        ))}
      </View>
      <PractiseButton onPractise={onPractise} />
    </>
  );
}

const styles = StyleSheet.create({
  // Two by two, as the web's on a phone, with room on the right for the shadow.
  tones: {
    alignSelf: "stretch",
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 16,
    marginRight: 8,
  },
  tile: {
    flexGrow: 1,
    flexBasis: "40%",
    alignItems: "center",
    gap: 6,
    paddingVertical: 14,
    paddingHorizontal: 6,
    backgroundColor: colors.board,
    borderWidth: BORDER,
    borderColor: colors.ink,
    boxShadow: pixelShadow(6),
  },
  wideTile: { flexBasis: 0 },
  on: { borderColor: colors.accent, boxShadow: pixelShadow(6, colors.accent) },
  name: {
    fontFamily: fonts.pixel,
    fontSize: 12,
    letterSpacing: 2,
    color: colors.muted,
  },
  syllable: { fontFamily: fonts.words, fontSize: 28, color: colors.ink },
  wideSyllable: { fontWeight: "600" },
  example: {
    fontFamily: fonts.words,
    fontSize: 18,
    color: colors.muted,
    textAlign: "center",
  },
});
