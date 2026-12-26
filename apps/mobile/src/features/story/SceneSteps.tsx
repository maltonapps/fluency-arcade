import { useRouter } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { PixelArt } from "@/components/ui/PixelArt";
import { CHEVRON_ROWS } from "@/features/study/boardArt";
import { BORDER, colors, fonts } from "@/theme/theme";

import { CheckIcon } from "./StoryGlyphs";
import { useStorySteps } from "./StoryStepsProvider";

/**
 * One step's button: its number and name, and a tick once opened, or for
 * STUDY the arrow that says it opens study mode, with its line under it.
 */
function Step({
  n,
  name,
  mark,
  line,
  onPress,
}: {
  n: number;
  name: string;
  mark: "done" | "out" | null;
  line?: string;
  onPress: () => void;
}) {
  const t = useTranslations();
  const label = [
    name,
    line,
    mark === "done"
      ? t("story.done")
      : mark === "out"
        ? t("story.opensStudy")
        : undefined,
  ]
    .filter((part) => part != null)
    .join(". ");

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [styles.step, pressed && styles.pressed]}
    >
      <View style={styles.top}>
        <Text style={styles.number}>{n}</Text>
        <Text style={styles.name}>{name}</Text>
        {mark === "done" && <CheckIcon color={colors.playerInk} />}
        {mark === "out" && (
          <PixelArt rows={CHEVRON_ROWS} px={3} color={colors.ink} />
        )}
      </View>
      {line != null && <Text style={styles.line}>{line}</Text>}
    </Pressable>
  );
}

/**
 * The scene's steps before playing it (board St57BStart, at App · 390):
 * LISTEN and WORDS, each with a tick once opened while the app runs, and
 * STUDY, which opens study mode on the scene's `words` (#780).
 */
export function SceneSteps({
  packId,
  sceneId,
  words,
}: {
  packId: string;
  sceneId: string;
  words: number;
}) {
  const t = useTranslations();
  const router = useRouter();
  const { seen } = useStorySteps();

  return (
    <View accessibilityLabel={t("story.stepsLabel")} style={styles.steps}>
      <Step
        n={1}
        name={t("story.steps.listen")}
        mark={seen(packId, sceneId, "listen") ? "done" : null}
        onPress={() => router.push(`/story/${sceneId}/listen`)}
      />
      <Step
        n={2}
        name={t("story.steps.words")}
        mark={seen(packId, sceneId, "words") ? "done" : null}
        onPress={() => router.push(`/story/${sceneId}/words`)}
      />
      <Step
        n={3}
        name={t("story.steps.study")}
        line={t("story.steps.studyLine", { n: words })}
        mark="out"
        onPress={() => router.push(`/study/session?scene=${sceneId}`)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  steps: { gap: 12 },
  step: {
    justifyContent: "center",
    gap: 6,
    minHeight: 54,
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: colors.white,
    borderWidth: BORDER,
    borderColor: colors.ink,
  },
  top: { flexDirection: "row", alignItems: "center", gap: 10 },
  pressed: { backgroundColor: colors.track },
  line: { fontFamily: fonts.words, fontSize: 15, color: colors.softInk },
  number: {
    width: 30,
    height: 30,
    fontFamily: fonts.pixelBold,
    fontSize: 16,
    lineHeight: 30,
    color: colors.board,
    textAlign: "center",
    backgroundColor: colors.ink,
  },
  name: {
    flex: 1,
    fontFamily: fonts.pixelBold,
    fontSize: 16,
    letterSpacing: 2,
    color: colors.ink,
  },
});
