import { nextLesson } from "@fluency-arcade/core/features/lessons/lessonsDone";
import { askedScript } from "@fluency-arcade/core/features/level-check/levelCheck";
import { FROM_LESSONS } from "@fluency-arcade/core/features/script/scriptLesson";
import { TOPICS } from "@fluency-arcade/core/packs/topics";
import type { PackShell } from "@fluency-arcade/core/packs/types";
import { useQuery } from "@tanstack/react-query";
import { type Href, useFocusEffect, useRouter } from "expo-router";
import { PixelRatio, ScrollView, StyleSheet } from "react-native";
import { useTranslations } from "use-intl";

import { AreaHeader } from "@/components/AreaHeader";
import { Screen } from "@/components/Screen";
import {
  opensScriptLesson,
  scriptLessonQuery,
} from "@/features/script/lessonPacks";
import { SCREEN_SIDES } from "@/features/script/lessonStyles";
import { useInFlight } from "@/lib/useInFlight";
import { useScreenSize } from "@/lib/useScreenSize";
import { colors } from "@/theme/theme";

import { SHADOW } from "./lessonLayout";
import { topicCountsQuery } from "./lessonQueries";
import { ScriptTile } from "./ScriptTile";
import { TopicTile } from "./TopicTile";
import { useLessonsDone } from "./useLessonsDone";

/** The room between tiles. */
const GAP = 12;

/** Before the pack is read: the ten topics every pack offers, their squares' room empty. */
const UNREAD = TOPICS.map((topic) => ({ topic, lessons: null }));

/**
 * The topics screen of word lessons (#1342, the web's #1299): one tile per
 * topic the pack offers, in the topics' order, two across, each opening its
 * next lesson not done, or its first again once all are, by the account's
 * lessons and those this device holds (#1481). A course with a
 * script lesson has its tile first, across the row (#1343).
 */
export function TopicsScreen({ pack }: { pack: PackShell }) {
  const t = useTranslations();
  const router = useRouter();
  const { width } = useScreenSize();
  const packId = pack.meta.id;
  const { done, opens } = useLessonsDone(packId);
  const script = opensScriptLesson(pack) ? askedScript(pack) : null;
  const { data: topics = UNREAD } = useQuery(topicCountsQuery(packId));
  const { data: lesson } = useQuery({
    ...scriptLessonQuery(packId),
    enabled: script != null,
  });
  // One push a press: a double tap would open a lesson twice.
  const opening = useInFlight<"lesson">();
  const open = (href: Href) => {
    if (opening.start("lesson")) {
      router.push(href);
    }
  };
  const scale = PixelRatio.get();
  const share = (width - SCREEN_SIDES - SHADOW - GAP) / 2;
  // Whole device pixels, so two tiles never wrap early.
  const tile = Math.floor(share * scale) / scale;

  // Back from a lesson, a tile opens again.
  useFocusEffect(opening.stop);

  return (
    <Screen>
      <AreaHeader title={t("lessons.title")} strip={colors.player} />
      <ScrollView
        accessibilityLabel={t("lessons.topicsLabel")}
        style={styles.scroll}
        contentContainerStyle={styles.tiles}
      >
        {script && (
          <ScriptTile
            script={script}
            letters={lesson?.letters ?? []}
            language={pack.meta.target}
            onPress={() => open(`/read?from=${FROM_LESSONS}`)}
          />
        )}
        {topics.map(({ topic, lessons }) => (
          <TopicTile
            key={topic}
            topic={topic}
            lessons={lessons}
            done={done[topic]}
            width={tile}
            onPress={
              lessons == null || !opens
                ? undefined
                : () =>
                    open(
                      `/study/lessons/${topic}?n=${String(nextLesson(done[topic], lessons))}`,
                    )
            }
          />
        ))}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  // Clear of the title's shadow.
  scroll: { marginTop: 8 },
  tiles: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: GAP,
    paddingTop: 12,
    paddingRight: SHADOW,
    paddingBottom: 16,
  },
});
