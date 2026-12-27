import type { Topic } from "@fluency-arcade/core/packs/topics";
import type { PackShell, WordItem } from "@fluency-arcade/core/packs/types";
import { useRouter } from "expo-router";
import { StyleSheet, Text } from "react-native";
import { useTranslations } from "use-intl";

import { AreaHeader } from "@/components/AreaHeader";
import { Screen } from "@/components/Screen";
import { goBack } from "@/lib/goBack";
import { useInFlight } from "@/lib/useInFlight";
import { useSettledPress } from "@/lib/useSettledPress";
import { colors, fonts } from "@/theme/theme";

import { LessonDone } from "./LessonDone";
import { LessonDrill } from "./LessonDrill";
import { MeetWords } from "./MeetWords";
import { useLesson } from "./useLesson";

/**
 * A word lesson (#1342, the web's #1299): the topic's name and the lesson's
 * number over its three steps, MEET 5 WORDS, the drill and LESSON DONE.
 * `n` is its number in the topic, from 1, of `of`. The screen keys it by its
 * address, so another lesson starts from its own first step.
 */
export function Lesson({
  pack,
  topic,
  n,
  of,
  words,
  notes,
}: {
  pack: PackShell;
  topic: Topic;
  n: number;
  of: number;
  words: readonly WordItem[];
  notes: ReadonlyMap<string, string>;
}) {
  const t = useTranslations();
  const router = useRouter();
  // Once per press: a double tap would go back a screen further, or skip a lesson.
  const leaving = useInFlight<"leave">();
  const { state, start, pick, again } = useLesson(pack, topic, n, words);
  // A double tap's second press must not also press what the first brought up in its place.
  const settled = useSettledPress(
    state.step === "drill" ? state.round : state.step,
  );
  const leave = () => {
    if (leaving.start("leave")) {
      goBack(router, "/study/lessons");
    }
  };
  const next = () => {
    if (!leaving.start("leave")) {
      return;
    }

    if (n >= of) {
      // ALL TOPICS, also from a lesson a link opened with no topics screen under it.
      router.dismissTo("/study/lessons");
    } else {
      router.replace(`/study/lessons/${topic}?n=${String(n + 1)}`);
    }
  };

  return (
    <Screen>
      <AreaHeader
        title={t(`topics.names.${topic}`)}
        strip={colors.player}
        ownRow
        onBack={leave}
        status={<LessonCount n={n} of={of} />}
      />
      {state.step === "meet" && (
        <MeetWords
          pack={pack}
          words={words}
          notes={notes}
          onStart={settled(start)}
        />
      )}
      {state.step === "drill" && (
        <LessonDrill
          state={state}
          pack={pack}
          onPick={(wordId) => settled(() => pick(wordId))()}
        />
      )}
      {state.step === "done" && (
        <LessonDone
          state={state}
          pack={pack}
          words={words}
          last={n >= of}
          onAgain={settled(again)}
          onNext={settled(next)}
        />
      )}
    </Screen>
  );
}

/** The lesson's number of the topic's lessons, n/m, in the bar. */
function LessonCount({ n, of }: { n: number; of: number }) {
  const t = useTranslations();

  return (
    <Text
      accessibilityLabel={t("lessons.lesson", { n, of })}
      style={styles.count}
    >
      {t("lessons.lessonShort", { n, of })}
    </Text>
  );
}

const styles = StyleSheet.create({
  count: {
    fontFamily: fonts.pixel,
    fontSize: 15,
    letterSpacing: 2,
    color: colors.board,
  },
});
