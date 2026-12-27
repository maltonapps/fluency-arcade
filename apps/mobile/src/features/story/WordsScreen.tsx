import { sceneWords } from "@fluency-arcade/core/features/story/scenes";
import { langText } from "@fluency-arcade/core/game/types";
import { withoutClarifier } from "@fluency-arcade/core/lib/matching";
import type { LanguagePack, Scene } from "@fluency-arcade/core/packs/types";
import { useQuery } from "@tanstack/react-query";
import { useFocusEffect, useRouter } from "expo-router";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { AreaHeader } from "@/components/AreaHeader";
import { LangText } from "@/components/LangText";
import { Screen } from "@/components/Screen";
import { PixelButton } from "@/components/ui/PixelButton";
import { Speaker } from "@/features/sound/Speaker";
import { sayLine } from "@/game/minigames/listening/useSpokenWord";
import { BORDER, colors, fonts, pixelShadow } from "@/theme/theme";

import { storyQuery } from "./storyQueries";
import { useStorySteps } from "./StoryStepsProvider";
import { useSceneVoices } from "./useSceneListen";

/**
 * WORDS (board St57BWords, at App · 390): the scene's words, each with its
 * English, the pack's note (once read) and a speaker button that says it
 * in STAFF's voice, then NEXT: STUDY, which opens study mode on them.
 * Opening it ticks the scene's WORDS step.
 */
export function WordsScreen({
  pack,
  scene,
}: {
  pack: LanguagePack;
  scene: Scene;
}) {
  const t = useTranslations();
  const router = useRouter();
  const { id: packId, target } = pack.meta;
  const { data } = useQuery(storyQuery(packId));
  const { staff } = useSceneVoices(target);
  const { mark } = useStorySteps();
  const words = sceneWords(
    [...pack.words, ...pack.grammar],
    scene,
    data?.notes ?? {},
  );

  // Only while it is in view: left open under another screen, it would tick the step of a course chosen there.
  useFocusEffect(() => {
    mark(packId, scene.id, "words");
  });

  return (
    <Screen>
      <AreaHeader
        title={scene.name.toUpperCase()}
        strip={colors.rival}
        ownRow
        back={`/story/${scene.id}`}
      />
      <ScrollView contentContainerStyle={styles.body}>
        <View style={styles.board}>
          <Text accessibilityRole="header" style={styles.title}>
            {t("story.wordsTitle", { n: words.length })}
          </Text>
          {words.map((word) => (
            <View key={word.id} style={styles.card}>
              <View style={styles.text}>
                <LangText
                  t={langText(target, word.target)}
                  style={styles.target}
                />
                <Text style={styles.base}>{word.base}</Text>
                {word.note != null && (
                  <Text style={styles.note}>{word.note}</Text>
                )}
              </View>
              {staff && (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t("story.say", { word: word.target })}
                  onPress={() =>
                    sayLine(
                      withoutClarifier(word.target),
                      target.code,
                      staff,
                      () => {},
                    )
                  }
                  style={({ pressed }) => [
                    styles.say,
                    pressed && styles.pressed,
                  ]}
                >
                  <Speaker on color={colors.ink} waveColor={colors.playerInk} />
                </Pressable>
              )}
            </View>
          ))}
          <PixelButton
            label={t("story.nextStudy")}
            onPress={() => router.push(`/study/session?scene=${scene.id}`)}
            style={styles.next}
          />
        </View>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { paddingTop: 22, paddingRight: 8, paddingBottom: 16 },
  board: {
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 16,
    backgroundColor: colors.board,
    borderWidth: BORDER,
    borderColor: colors.ink,
    boxShadow: pixelShadow(8),
  },
  title: {
    paddingBottom: 12,
    fontFamily: fonts.pixelBold,
    fontSize: 18,
    letterSpacing: 3,
    color: colors.ink,
    borderBottomWidth: BORDER,
    borderColor: colors.ink,
  },
  card: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    minHeight: 100,
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: colors.white,
    borderWidth: 3,
    borderColor: colors.line,
  },
  text: { flex: 1, gap: 4 },
  target: { fontSize: 22, lineHeight: 28, color: colors.ink },
  base: { fontFamily: fonts.words, fontSize: 16, color: colors.ink },
  note: {
    fontFamily: fonts.words,
    fontSize: 13,
    lineHeight: 17,
    color: colors.muted,
  },
  say: {
    alignItems: "center",
    justifyContent: "center",
    minWidth: 44,
    minHeight: 44,
    borderWidth: 3,
    borderColor: colors.ink,
  },
  pressed: { backgroundColor: colors.track },
  next: { marginTop: 8 },
});
