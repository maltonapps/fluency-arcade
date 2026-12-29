import { askedScript } from "@fluency-arcade/core/features/level-check/levelCheck";
import { FROM_LESSONS } from "@fluency-arcade/core/features/script/scriptLesson";
import { TOPICS } from "@fluency-arcade/core/packs/topics";
import type { PackShell } from "@fluency-arcade/core/packs/types";
import { useQuery } from "@tanstack/react-query";
import { type Href, useFocusEffect, useRouter } from "expo-router";
import { type ComponentRef, type ReactNode, useRef } from "react";
import { PixelRatio, ScrollView, StyleSheet, View } from "react-native";
import { useTranslations } from "use-intl";

import { AreaHeader } from "@/components/AreaHeader";
import { Screen } from "@/components/Screen";
import { WideScroll } from "@/components/WideScroll";
import {
  opensScriptLesson,
  scriptLessonQuery,
} from "@/features/script/lessonPacks";
import { SCREEN_SIDES } from "@/features/script/lessonStyles";
import { groupProps } from "@/lib/ariaProps";
import { useArrowFocus } from "@/lib/useArrowFocus";
import { useInFlight } from "@/lib/useInFlight";
import { useScreenSize } from "@/lib/useScreenSize";
import { useWide } from "@/lib/WideScreen";
import { colors } from "@/theme/theme";

import { SHADOW } from "./lessonLayout";
import { topicCountsQuery } from "./lessonQueries";
import { topicHref } from "./lessonsShown";
import { ScriptTile } from "./ScriptTile";
import { TopicTile } from "./TopicTile";
import { useLessonsDone, useSendHeldLessons } from "./useLessonsDone";
import { WIDE_SHADOW, wideTiles } from "./wideTiles";

/** The room between tiles. */
const GAP = 12;

/** How far a desktop's tiles reach up, for the first row's focus corners. */
const WIDE_ABOVE = 16;

/** Before the pack is read: the ten topics every pack offers, their squares' room empty. */
const UNREAD = TOPICS.map((topic) => ({ topic, lessons: null }));

/**
 * The topics screen of word lessons (#1342, the web's #1299): one tile per
 * topic the pack offers, in the topics' order, two across, each opening its
 * next lesson not done, or its first again once all are, by the account's
 * lessons and those this device holds (#1481). A course with a
 * script lesson has its tile first, across the row (#1343). On a desktop
 * they are five across, and the arrows move between them.
 */
export function TopicsScreen({ pack }: { pack: PackShell }) {
  const t = useTranslations();
  const router = useRouter();
  const packId = pack.meta.id;
  const shown = useLessonsDone(packId);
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
  const sizes = useTileSizes(
    topics.map(({ topic }) => t(`topics.names.${topic}`)),
  );

  useSendHeldLessons();

  // Back from a lesson, a tile opens again.
  useFocusEffect(opening.stop);

  return (
    <Screen>
      <AreaHeader title={t("lessons.title")} strip={colors.player} />
      <Tiles label={t("lessons.topicsLabel")} gap={sizes.gap}>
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
            done={shown.done[topic]}
            width={sizes.tile}
            nameSize={sizes.name}
            onPress={
              lessons == null
                ? undefined
                : () => open(topicHref(topic, lessons, shown))
            }
          />
        ))}
      </Tiles>
    </Screen>
  );
}

/** A tile's width, the gap between two and, on a desktop, the type size of `names`. */
function useTileSizes(names: readonly string[]): {
  tile: number;
  gap: number;
  name?: number;
} {
  const { width } = useScreenSize();
  const wide = useWide();
  const scale = PixelRatio.get();

  if (wide) {
    return wideTiles(wide, scale * wide.s, names);
  }

  const share = (width - SCREEN_SIDES - SHADOW - GAP) / 2;

  // Whole device pixels, so two tiles never wrap early.
  return { tile: Math.floor(share * scale) / scale, gap: GAP };
}

/** What the tiles scroll in: in the middle of a desktop's page, from its top on an upright tablet. */
function Tiles({
  label,
  gap,
  children,
}: {
  label: string;
  gap: number;
  children: ReactNode;
}) {
  const wide = useWide();
  const tiles = useRef<ComponentRef<typeof View>>(null);

  useArrowFocus(tiles);

  return wide ? (
    <WideScroll
      wide={wide}
      above={WIDE_ABOVE}
      style={!wide.upright && styles.middle}
    >
      <View
        ref={tiles}
        {...groupProps(label)}
        style={[styles.wideTiles, { gap }]}
      >
        {children}
      </View>
    </WideScroll>
  ) : (
    <ScrollView
      accessibilityLabel={label}
      style={styles.scroll}
      contentContainerStyle={styles.tiles}
    >
      {children}
    </ScrollView>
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
  middle: { justifyContent: "center" },
  wideTiles: {
    flexDirection: "row",
    flexWrap: "wrap",
    // Room for the tiles' shadows.
    paddingRight: WIDE_SHADOW,
    paddingBottom: WIDE_SHADOW,
  },
});
