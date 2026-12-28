import { sceneStates } from "@fluency-arcade/core/features/story/sceneList";
import type { Scene } from "@fluency-arcade/core/packs/types";
import { useQuery } from "@tanstack/react-query";
import { ScrollView, StyleSheet } from "react-native";
import { useTranslations } from "use-intl";

import { AreaHeader } from "@/components/AreaHeader";
import { Screen } from "@/components/Screen";
import { longestWord } from "@/lib/pickFont";
import { useScreenSize } from "@/lib/useScreenSize";
import { colors } from "@/theme/theme";

import { SCENE_NAME, SceneCard } from "./SceneCard";
import { storyQuery } from "./storyQueries";

/**
 * The scene list (board St57BScenes, at App · 390): the pack's scenes in
 * order, each with its chip. Every scene is open to the account, in any
 * order, but the premium stories only with premium (#1471). Until the
 * account's cleared scenes are read (or offline) each shows PLAY, the first
 * lit. A card whose chip leaves the names' longest word no room drops it to
 * a row of its own, as the web's does (#1324).
 */
export function SceneList({
  packId,
  scenes,
  hasPremium,
}: {
  packId: string;
  scenes: readonly Scene[];
  hasPremium: boolean;
}) {
  const t = useTranslations();
  const { data } = useQuery(storyQuery(packId));
  const states = sceneStates(scenes, data?.cleared ?? {}, hasPremium);
  const { fontScale } = useScreenSize();
  const textWidth =
    fontScale *
    longestWord(
      scenes.map((scene) => scene.name.toUpperCase()),
      SCENE_NAME.fontSize,
      SCENE_NAME.letterSpacing,
    );

  return (
    <Screen>
      <AreaHeader title={t("story.title")} strip={colors.rival} />
      <ScrollView
        accessibilityLabel={t("story.scenesLabel")}
        contentContainerStyle={styles.list}
      >
        {scenes.map((scene, i) => (
          <SceneCard
            key={scene.id}
            packId={packId}
            scene={scene}
            number={i + 1}
            state={states[i]}
            textWidth={textWidth}
          />
        ))}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { gap: 12, paddingTop: 22, paddingRight: 8, paddingBottom: 16 },
});
