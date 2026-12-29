import { WORD_LESSON } from "@fluency-arcade/core/config/game";
import type { Topic } from "@fluency-arcade/core/packs/topics";
import { useRouter } from "expo-router";
import { StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { AreaHeader } from "@/components/AreaHeader";
import { Screen } from "@/components/Screen";
import { goBack } from "@/lib/goBack";
import { useWide } from "@/lib/WideScreen";
import { colors } from "@/theme/theme";

import { lessonLayout, ROW_HEIGHT, WIDE_ROW, wideLayout } from "./lessonLayout";
import { LessonStep } from "./LessonStep";
import { StartButton } from "./StartButton";

/** A word lesson while its words load: the topic's name and MEET 5 WORDS over five empty rows, where the words come in, and a desktop's START under them. */
export function LessonFallback({ topic }: { topic: Topic }) {
  const t = useTranslations();
  const router = useRouter();
  const wide = useWide() !== null;

  return (
    <Screen>
      <AreaHeader
        title={t(`topics.names.${topic}`)}
        strip={colors.player}
        ownRow
        account={false}
        onBack={() => goBack(router, "/study/lessons")}
      />
      <LessonStep foot={wide && <StartButton />}>
        <View style={[lessonLayout.head, wide && wideLayout.head]}>
          <Text
            accessibilityRole="header"
            style={[lessonLayout.heading, wide && wideLayout.heading]}
          >
            {t("lessons.meet", { n: WORD_LESSON.words })}
          </Text>
        </View>
        <View style={[lessonLayout.list, wide && wideLayout.list]}>
          {Array.from({ length: WORD_LESSON.words }, (_, i) => (
            <View
              key={i}
              style={[
                styles.row,
                wide && styles.wideRow,
                i === WORD_LESSON.words - 1 && styles.last,
              ]}
            />
          ))}
        </View>
      </LessonStep>
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: {
    height: ROW_HEIGHT,
    borderBottomWidth: 3,
    borderColor: colors.track,
  },
  wideRow: { height: WIDE_ROW.height },
  last: { borderBottomWidth: 0 },
});
