import { SCRIPT_LESSON } from "@fluency-arcade/core/config/game";
import type { AskedScript } from "@fluency-arcade/core/features/level-check/levelCheck";
import { hasChart } from "@fluency-arcade/core/features/script/scriptLesson";
import type {
  LanguageInfo,
  ScriptLetter,
} from "@fluency-arcade/core/packs/types";
import { StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { LangText } from "@/components/LangText";
import { PixelButton } from "@/components/ui/PixelButton";
import { useLevelWide, wideGo } from "@/features/level-check/levelStyles";
import { onePress } from "@/lib/onePress";
import { useFirstFocus } from "@/lib/useFirstFocus";
import { useWide } from "@/lib/WideScreen";
import { BORDER, colors, fonts, pixelShadow } from "@/theme/theme";

import { ChartStrip } from "./ChartStrip";
import { LessonPanel } from "./LessonParts";
import { lessonStyles } from "./lessonStyles";

const DONE = { step: "done" } as const;

/**
 * HANGUL DONE (the web's `DoneStep`): the whole chart in teal and its
 * letter count, then AGAIN (the first step) or PLAY, LESSONS when the topics screen opened it
 * (leaves as BACK does).
 * A lesson of characters, with no chart (#1045), has its count (tones
 * first, CHINESE DONE, #1053) under the heading, over a row of its first
 * characters.
 */
export function DoneStep({
  script,
  letters,
  tones,
  language,
  fromLessons,
  onAgain,
  onLeave,
}: {
  script: AskedScript;
  letters: readonly ScriptLetter[];
  tones: number;
  language: LanguageInfo;
  /** LESSONS opened it (#1342): the last button goes back there, and says so. */
  fromLessons: boolean;
  onAgain: () => void;
  onLeave: () => void;
}) {
  const t = useTranslations();
  const count = (
    <Text style={styles.count}>
      {t(`script.${script}.count`, { n: letters.length, tones })}
    </Text>
  );

  return (
    <>
      <LessonPanel style={styles.panel}>
        <Text accessibilityRole="header" style={styles.heading}>
          {t(`script.${script}.done`)}
        </Text>
        {hasChart(letters) ? (
          <>
            <ChartStrip
              letters={letters}
              state={DONE}
              language={language}
              full
            />
            {count}
          </>
        ) : (
          <>
            {count}
            <View aria-hidden style={styles.doneTiles}>
              {letters.slice(0, SCRIPT_LESSON.doneSample).map((l) => (
                <View key={l.letter} style={styles.doneTile}>
                  <LangText
                    t={{
                      text: l.letter,
                      lang: language.code,
                      dir: language.dir,
                    }}
                    style={styles.doneLetter}
                  />
                </View>
              ))}
            </View>
          </>
        )}
      </LessonPanel>
      <Foot fromLessons={fromLessons} onAgain={onAgain} onLeave={onLeave} />
    </>
  );
}

/** AGAIN and PLAY, where a desktop's keys go on. */
function Foot({
  fromLessons,
  onAgain,
  onLeave,
}: {
  fromLessons: boolean;
  onAgain: () => void;
  onLeave: () => void;
}) {
  const t = useTranslations();
  const wide = useLevelWide();
  const play = useFirstFocus(useWide() !== null);

  return (
    <View style={styles.foot}>
      <PixelButton
        variant="quiet"
        label={t("script.again")}
        onPress={onePress(onAgain)}
        style={[styles.again, wide && styles.wideAgain]}
      />
      <PixelButton
        ref={play}
        label={t(fromLessons ? "lessons.title" : "script.play")}
        onPress={onLeave}
        style={[lessonStyles.practise, wide && wideGo(wide)]}
        labelStyle={lessonStyles.practiseLabel}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { gap: 14 },
  heading: {
    fontFamily: fonts.pixelBold,
    fontSize: 26,
    letterSpacing: 3,
    color: colors.ink,
  },
  count: {
    fontFamily: fonts.pixel,
    fontSize: 17,
    letterSpacing: 2,
    color: colors.ink,
  },
  doneTiles: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: 6,
  },
  doneTile: {
    alignItems: "center",
    justifyContent: "center",
    width: 48,
    height: 56,
    backgroundColor: colors.board,
    borderWidth: BORDER,
    borderColor: colors.ink,
    boxShadow: pixelShadow(4),
  },
  doneLetter: { fontSize: 24, color: colors.ink },
  foot: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 14,
  },
  again: { minHeight: 52, paddingHorizontal: 18 },
  wideAgain: { minHeight: 44, paddingHorizontal: 14 },
});
