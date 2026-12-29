import type { PackShell, WordItem } from "@fluency-arcade/core/packs/types";
import {
  type GestureResponderEvent,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useTranslations } from "use-intl";

import { PixelButton } from "@/components/ui/PixelButton";
import { useSayItems } from "@/features/daily/useSayItems";
import { Speaker } from "@/features/sound/Speaker";
import { VoicePlace } from "@/features/sound/VoicePlace";
import { groupProps } from "@/lib/ariaProps";
import { useAnswerSizes } from "@/lib/useAnswerSizes";
import { useWide } from "@/lib/WideScreen";
import { colors } from "@/theme/theme";

import { lessonLayout, wideLayout } from "./lessonLayout";
import { LessonStep } from "./LessonStep";
import { StartButton } from "./StartButton";
import { WordRow } from "./WordRow";

/**
 * MEET 5 WORDS (the web's `MeetWords`): the lesson's words as rows, each
 * with its meanings, the pack's note for it where it has one, and a speaker;
 * PLAY ALL says the five in order; START, pinned under them, begins the
 * drill. With no voice for the language there are no speakers and no PLAY
 * ALL. Nothing is kept for this step.
 */
export function MeetWords({
  pack,
  words,
  notes,
  onStart,
}: {
  pack: PackShell;
  words: readonly WordItem[];
  /** The pack's notes, by word id. */
  notes: ReadonlyMap<string, string>;
  onStart: (press: GestureResponderEvent) => void;
}) {
  const t = useTranslations();
  const wide = useWide();
  const { slop } = useAnswerSizes();
  const { saying, canSay, sayOne, sayAll } = useSayItems(
    words,
    pack.meta.target,
  );

  return (
    <LessonStep foot={<StartButton onStart={onStart} />}>
      <View style={[lessonLayout.head, wide && wideLayout.head]}>
        <Text
          accessibilityRole="header"
          style={[lessonLayout.heading, wide && wideLayout.heading]}
        >
          {t("lessons.meet", { n: words.length })}
        </Text>
        <VoicePlace canSay={canSay}>
          <PixelButton
            variant="quiet"
            label={t("daily.learn.playAll")}
            icon={
              <Speaker
                on
                color={colors.board}
                waveColor={colors.accent}
                px={wide ? 2 : undefined}
              />
            }
            hitSlop={slop}
            onPress={sayAll}
            style={[
              styles.playAll,
              wide && [styles.widePlayAll, { minHeight: 44 / wide.s }],
            ]}
            labelStyle={[styles.playAllLabel, wide && styles.widePlayAllLabel]}
          />
        </VoicePlace>
      </View>
      <View
        {...groupProps(t("lessons.wordsLabel"))}
        style={[lessonLayout.list, wide && wideLayout.list]}
      >
        {words.map((word, i) => (
          <WordRow
            key={word.id}
            pack={pack}
            word={word}
            note={notes.get(word.id)}
            saying={saying === word.id}
            canSay={canSay}
            onSay={() => sayOne(word.id)}
            last={i === words.length - 1}
          />
        ))}
      </View>
    </LessonStep>
  );
}

const styles = StyleSheet.create({
  playAll: { maxWidth: "56%", paddingHorizontal: 10 },
  playAllLabel: { flexShrink: 1, fontSize: 13, letterSpacing: 1 },
  widePlayAll: { maxWidth: "none", paddingHorizontal: 14, paddingVertical: 4 },
  widePlayAllLabel: { fontSize: 16, letterSpacing: 2 },
});
