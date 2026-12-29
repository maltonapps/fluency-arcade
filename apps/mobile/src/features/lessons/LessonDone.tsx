import {
  type LessonState,
  missedWords,
} from "@fluency-arcade/core/features/lessons/lessonDrill";
import type { PackShell, WordItem } from "@fluency-arcade/core/packs/types";
import {
  type GestureResponderEvent,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useTranslations } from "use-intl";

import { PixelButton } from "@/components/ui/PixelButton";
import { useFirstFocus } from "@/lib/useFirstFocus";
import { useWide } from "@/lib/WideScreen";
import { colors, fonts } from "@/theme/theme";

import { DONE_GAP, DONE_SHADOW, DoneWord } from "./DoneWord";
import { lessonLayout, wideGo, wideLayout } from "./lessonLayout";
import { LessonStep } from "./LessonStep";

/**
 * LESSON DONE (the web's `LessonDone` at phone size): the five words as
 * rows, each with its meaning and a teal tick, or a red cross for a word
 * missed either way round. NEXT LESSON opens the topic's next lesson; on its
 * `last` it reads ALL TOPICS and goes to the topics screen. AGAIN replays
 * this one from MEET 5 WORDS. On a desktop the words are tiles side by side,
 * and the keys start on NEXT LESSON.
 */
export function LessonDone({
  state,
  pack,
  words,
  last,
  onAgain,
  onNext,
}: {
  state: LessonState;
  pack: PackShell;
  words: readonly WordItem[];
  last: boolean;
  onAgain: (press: GestureResponderEvent) => void;
  onNext: (press: GestureResponderEvent) => void;
}) {
  const t = useTranslations();
  const missed = missedWords(state);
  const wide = useWide();
  const go = wide && wideGo(wide);
  const first = useFirstFocus(wide !== null);

  return (
    <LessonStep
      foot={
        <>
          <PixelButton
            variant="quiet"
            label={t("script.again")}
            onPress={onAgain}
            style={[
              styles.again,
              wide && [styles.wideAgain, { minHeight: 52 / wide.s }],
            ]}
          />
          <PixelButton
            ref={first}
            label={t(last ? "lessons.allTopics" : "lessons.next")}
            onPress={onNext}
            style={[styles.next, go && [styles.wideNext, go.button]]}
            labelStyle={[styles.nextLabel, go?.label]}
          />
        </>
      }
    >
      <View
        style={[
          lessonLayout.board,
          wide && [wideLayout.board, styles.wideBoard],
        ]}
      >
        <Text
          accessibilityRole="header"
          style={[styles.heading, wide && styles.wideHeading]}
        >
          {t("lessons.done")}
        </Text>
        <View style={[styles.words, wide && styles.wideWords]}>
          {words.map((word) => (
            <DoneWord
              key={word.id}
              pack={pack}
              word={word}
              missed={missed.has(word.id)}
            />
          ))}
        </View>
      </View>
    </LessonStep>
  );
}

const styles = StyleSheet.create({
  heading: {
    fontFamily: fonts.pixelBold,
    fontSize: 24,
    letterSpacing: 3,
    color: colors.playerInk,
    textAlign: "center",
  },
  words: { alignSelf: "stretch", gap: 8, paddingRight: DONE_SHADOW },
  again: { minHeight: 52, paddingHorizontal: 12 },
  next: { flex: 1, minHeight: 52, paddingHorizontal: 10 },
  nextLabel: { fontSize: 16, letterSpacing: 1, textAlign: "center" },
  wideBoard: { gap: 14 },
  wideHeading: { fontSize: 26 },
  wideWords: { flexDirection: "row", gap: DONE_GAP },
  wideAgain: { paddingHorizontal: 20 },
  // As wide as its text.
  wideNext: { flex: 0, flexBasis: "auto" },
});
