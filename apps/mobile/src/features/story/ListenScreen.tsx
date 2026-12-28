import type { BreakdownGrammar } from "@fluency-arcade/core/features/story/scenes";
import type { LanguageInfo, Scene } from "@fluency-arcade/core/packs/types";
import { useFocusEffect } from "expo-router";
import { StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { Screen } from "@/components/Screen";
import { PixelButton } from "@/components/ui/PixelButton";
import { DuelFrame, HudRow } from "@/features/duel/DuelFrame";
import { useKey } from "@/lib/useKey";
import { colors, fonts } from "@/theme/theme";

import { LineSquares } from "./LineSquares";
import { ListenThread } from "./ListenThread";
import { ArrowIcon } from "./StoryGlyphs";
import { useStorySteps } from "./StoryStepsProvider";
import { useSceneListen } from "./useSceneListen";

type Listen = ReturnType<typeof useSceneListen>;

/**
 * LISTEN (board St57BListen, at App · 390): the scene said one line at a
 * time, the line big in the target language with its English under it and
 * the line before it small above, a square per line, and PAUSE, REPLAY,
 * PREVIOUS and NEXT. The last line's NEXT goes back to the scene's page.
 * Opening it ticks the scene's LISTEN step. `grammar` holds the pack's
 * grammar points the scene's breakdowns name (#877).
 */
export function ListenScreen({
  packId,
  scene,
  grammar,
  target,
  onBack,
}: {
  packId: string;
  scene: Scene;
  grammar: BreakdownGrammar[];
  target: LanguageInfo;
  onBack: () => void;
}) {
  const t = useTranslations();
  const listen = useSceneListen(scene, target);
  const { mark } = useStorySteps();

  useKey("Escape", onBack);

  // Only while it is in view: left open under another screen, it would tick the step of a course chosen there.
  useFocusEffect(() => {
    mark(packId, scene.id, "listen");
  });

  return (
    <Screen game>
      <DuelFrame onBack={onBack} backLabel={t("nav.backAria")}>
        <HudRow>
          <View style={styles.squares}>
            <LineSquares
              states={scene.lines.map((_, i) =>
                i < listen.index
                  ? "heard"
                  : i === listen.index
                    ? "now"
                    : "toCome",
              )}
              label={t("story.linesAria", {
                n: listen.index + 1,
                total: scene.lines.length,
              })}
            />
          </View>
        </HudRow>
        <View style={styles.board}>
          <ListenThread
            scene={scene}
            grammar={grammar}
            target={target}
            listen={listen}
          />
          <ListenNav scene={scene} listen={listen} onBack={onBack} />
        </View>
      </DuelFrame>
    </Screen>
  );
}

/** PREVIOUS, the line's number and NEXT; the last line's NEXT goes back to the scene. */
function ListenNav({
  scene,
  listen,
  onBack,
}: {
  scene: Scene;
  listen: Listen;
  onBack: () => void;
}) {
  const t = useTranslations();
  const end = listen.index >= listen.last;

  return (
    <View style={styles.nav}>
      <PixelButton
        icon={<ArrowIcon to="previous" color={colors.ink} />}
        accessibilityLabel={t("story.previousAria")}
        disabled={listen.index === 0}
        onPress={listen.previous}
        style={styles.outlined}
      />
      <Text style={styles.lineOf}>
        {t("story.lineOf", {
          n: listen.index + 1,
          total: scene.lines.length,
        })}
      </Text>
      <PixelButton
        label={end ? t("story.backToScene") : t("story.next")}
        icon={end ? undefined : <ArrowIcon to="next" color={colors.ink} />}
        onPress={end ? onBack : listen.next}
        style={[styles.outlined, styles.next]}
        labelStyle={styles.navLabel}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  squares: { flex: 1 },
  board: { flex: 1, gap: 18, paddingHorizontal: 16, paddingTop: 12 },
  outlined: {
    backgroundColor: colors.board,
    borderColor: colors.ink,
    boxShadow: "none",
  },
  nav: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    paddingBottom: 16,
  },
  lineOf: {
    fontFamily: fonts.pixelBold,
    fontSize: 13,
    letterSpacing: 2,
    color: colors.muted,
  },
  // The arrow after the label, as the web's NEXT.
  next: { flexDirection: "row-reverse" },
  navLabel: { fontSize: 15 },
});
