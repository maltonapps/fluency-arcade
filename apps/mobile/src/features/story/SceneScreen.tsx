import { sceneWordIds } from "@fluency-arcade/core/features/story/scenes";
import { langText } from "@fluency-arcade/core/game/types";
import { getPackShell } from "@fluency-arcade/core/packs/index";
import type { Scene } from "@fluency-arcade/core/packs/types";
import { useQuery } from "@tanstack/react-query";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { AreaHeader } from "@/components/AreaHeader";
import { LangText } from "@/components/LangText";
import { Screen } from "@/components/Screen";
import { BORDER, colors, fonts, pixelShadow } from "@/theme/theme";

import { PlayPanel } from "./PlayPanel";
import { SCENE_BOARD } from "./sceneBoard";
import { SceneChip } from "./SceneChip";
import { SceneSteps } from "./SceneSteps";
import { SceneIcon } from "./StoryGlyphs";
import { storyQuery } from "./storyQueries";

/**
 * A scene's page (board St57BStart, at App · 390): its name and counts,
 * CLEARED and the hardest difficulty once cleared, the steps LISTEN and
 * WORDS, and PLAY THE SCENE with its difficulty and START.
 */
export function SceneScreen({
  packId,
  scene,
}: {
  packId: string;
  scene: Scene;
}) {
  const t = useTranslations();
  const { target } = getPackShell(packId).meta;
  const { data } = useQuery(storyQuery(packId));
  const cleared = data?.cleared[scene.id];

  return (
    <Screen>
      <AreaHeader
        title={scene.name.toUpperCase()}
        strip={colors.rival}
        ownRow
        back="/story"
      />
      <ScrollView contentContainerStyle={styles.body}>
        <View style={styles.board}>
          <View style={styles.head}>
            <View style={styles.art}>
              <SceneIcon
                icon={scene.icon}
                px={6}
                color={colors.rival}
                detail={colors.ink}
              />
            </View>
            <View style={styles.headText}>
              <Text accessibilityRole="header" style={styles.name}>
                {scene.name.toUpperCase()}
              </Text>
              <Text style={styles.meta}>
                <LangText t={langText(target, scene.target)} />
                {` · ${t("story.counts", {
                  lines: scene.lines.length,
                  words: sceneWordIds(scene).length,
                })}`}
              </Text>
            </View>
          </View>
          {cleared && (
            <View style={styles.cleared}>
              <SceneChip
                state="cleared"
                label={t("story.clearedAt", {
                  difficulty: t(`story.difficulties.${cleared}`),
                })}
              />
            </View>
          )}
          <SceneSteps
            packId={packId}
            sceneId={scene.id}
            words={sceneWordIds(scene).length}
          />
          <PlayPanel sceneId={scene.id} language={target.name} />
        </View>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { paddingTop: 22, paddingRight: SCENE_BOARD.shadow, paddingBottom: 16 },
  board: {
    gap: 18,
    paddingHorizontal: SCENE_BOARD.pad,
    paddingVertical: 16,
    backgroundColor: colors.board,
    borderWidth: BORDER,
    borderColor: colors.ink,
    boxShadow: pixelShadow(SCENE_BOARD.shadow),
  },
  head: { flexDirection: "row", alignItems: "center", gap: 14 },
  art: {
    alignItems: "center",
    justifyContent: "center",
    width: 72,
    height: 72,
    backgroundColor: colors.ink,
  },
  headText: { flex: 1, gap: 3 },
  name: {
    fontFamily: fonts.pixelBold,
    fontSize: 20,
    letterSpacing: 3,
    color: colors.ink,
  },
  meta: { fontFamily: fonts.words, fontSize: 16, color: colors.softInk },
  cleared: { flexDirection: "row" },
});
