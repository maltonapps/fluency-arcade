import { WORD_LESSON } from "@fluency-arcade/core/config/game";
import type { Topic } from "@fluency-arcade/core/packs/topics";
import { useRouter } from "expo-router";
import { StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { AreaHeader } from "@/components/AreaHeader";
import { Screen } from "@/components/Screen";
import { goBack } from "@/lib/goBack";
import { colors } from "@/theme/theme";

import { lessonLayout, ROW_HEIGHT } from "./lessonLayout";

/** A word lesson while its words load: the topic's name and MEET 5 WORDS over five empty rows, where the words come in. */
export function LessonFallback({ topic }: { topic: Topic }) {
  const t = useTranslations();
  const router = useRouter();

  return (
    <Screen>
      <AreaHeader
        title={t(`topics.names.${topic}`)}
        strip={colors.player}
        ownRow
        onBack={() => goBack(router, "/study/lessons")}
      />
      <View style={[lessonLayout.scroll, lessonLayout.body]}>
        <View style={lessonLayout.head}>
          <Text accessibilityRole="header" style={lessonLayout.heading}>
            {t("lessons.meet", { n: WORD_LESSON.words })}
          </Text>
        </View>
        <View style={lessonLayout.list}>
          {Array.from({ length: WORD_LESSON.words }, (_, i) => (
            <View
              key={i}
              style={[styles.row, i === WORD_LESSON.words - 1 && styles.last]}
            />
          ))}
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: {
    height: ROW_HEIGHT,
    borderBottomWidth: 3,
    borderColor: colors.track,
  },
  last: { borderBottomWidth: 0 },
});
