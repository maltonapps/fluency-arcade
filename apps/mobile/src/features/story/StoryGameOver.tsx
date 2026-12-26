import { isUnsaved } from "@fluency-arcade/core/features/duel/gameSave";
import type { StoryDifficulty } from "@fluency-arcade/core/features/story/storyRounds";
import { type DuelState, padScore } from "@fluency-arcade/core/game/duel";
import { progressSquares } from "@fluency-arcade/core/game/progressSquares";
import { langText } from "@fluency-arcade/core/game/types";
import type { LanguagePack, Scene } from "@fluency-arcade/core/packs/types";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { LangText } from "@/components/LangText";
import { PixelButton } from "@/components/ui/PixelButton";
import { NotSaved } from "@/features/duel/NotSaved";
import { useAnnounce } from "@/lib/useAnnounce";
import { colors, fonts } from "@/theme/theme";

import { LineSquares } from "./LineSquares";
import { ArrowIcon } from "./StoryGlyphs";
import { StoryReview } from "./StoryReview";

/**
 * A scene's game over (board St57BOver, at App · 390): SCENE CLEARED or
 * OUT OF HEARTS with the pack's phrase, the score at its difficulty, the
 * line squares and the count, and each line missed to review with the
 * answer given struck through. Cleared offers NEXT SCENE (when there is
 * one) and PLAY AGAIN; lost, START and SCENE.
 */
export function StoryGameOver({
  state,
  pack,
  scene,
  difficulty,
  nextSceneId,
  onStart,
  onRetrySave,
  onScene,
}: {
  state: DuelState;
  pack: LanguagePack;
  scene: Scene;
  difficulty: StoryDifficulty;
  nextSceneId: string | null;
  onStart: () => void;
  /** TRY AGAIN, when the game wasn't saved. */
  onRetrySave: () => void;
  onScene: (sceneId: string) => void;
}) {
  const t = useTranslations();
  const cleared = state.hearts.you > 0;
  const squares = progressSquares(state);
  const right = squares.filter((s) => s === "right").length;
  const phrase = cleared ? pack.feedback.stageClear : pack.feedback.gameOver;
  const title = cleared ? t("story.over.cleared") : t("story.over.lost");

  useAnnounce(
    `${title}. ${t("story.over.linesAria", { n: right, total: squares.length })}${isUnsaved(state) ? `. ${t("gameNotSaved")}` : ""}`,
  );

  return (
    <ScrollView
      accessibilityLiveRegion="polite"
      contentContainerStyle={styles.panel}
    >
      <View style={styles.head}>
        <Text
          accessibilityRole="header"
          style={[styles.title, cleared ? styles.cleared : styles.lost]}
        >
          {title}
        </Text>
        {phrase != null && (
          <LangText
            t={langText(pack.meta.target, phrase)}
            style={styles.phrase}
          />
        )}
        <Text style={styles.label}>
          {t("story.over.score", {
            difficulty: t(`story.difficulties.${difficulty}`),
          })}
        </Text>
        <Text style={styles.score}>{padScore(state.score)}</Text>
        <NotSaved save={state.save} onRetry={onRetrySave} />
      </View>
      <OverActions
        cleared={cleared}
        sceneId={scene.id}
        nextSceneId={cleared ? nextSceneId : null}
        onStart={onStart}
        onScene={onScene}
      />
      <View style={styles.lines}>
        <LineSquares
          states={squares}
          label={t("story.over.linesAria", { n: right, total: squares.length })}
        />
        <Text style={styles.count}>
          {cleared
            ? t("story.over.right", { n: right, total: squares.length })
            : t("story.over.outOn", {
                n: state.rounds.length,
                total: squares.length,
              })}
        </Text>
      </View>
      <StoryReview state={state} scene={scene} pack={pack} />
    </ScrollView>
  );
}

/** Cleared: NEXT SCENE (when there is one) and PLAY AGAIN; lost: START and SCENE. */
function OverActions({
  cleared,
  sceneId,
  nextSceneId: next,
  onStart,
  onScene,
}: {
  cleared: boolean;
  sceneId: string;
  nextSceneId: string | null;
  onStart: () => void;
  onScene: (sceneId: string) => void;
}) {
  const t = useTranslations();

  return (
    <View style={styles.actions}>
      {next != null && (
        <PixelButton
          label={t("story.over.nextScene")}
          icon={<ArrowIcon to="next" color={colors.ink} />}
          onPress={() => onScene(next)}
          style={styles.reverse}
        />
      )}
      <PixelButton
        label={cleared ? t("story.over.playAgain") : t("story.over.start")}
        onPress={onStart}
        style={next != null && styles.outlined}
      />
      {!cleared && (
        <PixelButton
          label={t("story.over.scene")}
          icon={<ArrowIcon to="previous" color={colors.ink} />}
          onPress={() => onScene(sceneId)}
          style={styles.outlined}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { gap: 18, paddingHorizontal: 20, paddingTop: 22, paddingBottom: 20 },
  head: { alignItems: "center", gap: 4 },
  title: {
    fontFamily: fonts.pixelBold,
    fontSize: 30,
    letterSpacing: 3,
    textAlign: "center",
  },
  cleared: { color: colors.playerInk },
  lost: { color: colors.rivalInk },
  phrase: { fontSize: 18, color: colors.muted, textAlign: "center" },
  label: {
    marginTop: 6,
    fontFamily: fonts.pixelBold,
    fontSize: 13,
    letterSpacing: 2,
    color: colors.muted,
  },
  score: {
    fontFamily: fonts.pixelBold,
    fontSize: 36,
    fontVariant: ["tabular-nums"],
    color: colors.ink,
  },
  actions: { gap: 12 },
  outlined: {
    backgroundColor: colors.board,
    borderColor: colors.ink,
    boxShadow: "none",
  },
  // The arrow after the label.
  reverse: { flexDirection: "row-reverse" },
  lines: { gap: 8 },
  count: {
    fontFamily: fonts.words,
    fontSize: 16,
    color: colors.softInk,
    textAlign: "center",
  },
});
