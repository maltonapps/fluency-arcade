import type { SceneState } from "@fluency-arcade/core/features/story/sceneList";
import { StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { colors, fonts } from "@/theme/theme";

import { CheckIcon, PlayMark } from "./StoryGlyphs";

/** A chip on the board: CLEARED (teal), PLAY lit (gold) or outlined. */
export function SceneChip({
  state,
  label,
}: {
  /** Not a locked scene's, which has the lock in the chip's place. */
  state: Exclude<SceneState, "locked" | "premium">;
  /** In place of CLEARED: the scene page's CLEARED · EASY. */
  label?: string;
}) {
  const t = useTranslations();

  if (state === "cleared") {
    return (
      <View style={[styles.chip, styles.cleared]}>
        <CheckIcon color={colors.ink} />
        <Text style={styles.text}>{label ?? t("story.cleared")}</Text>
      </View>
    );
  }

  return (
    <View style={[styles.chip, state === "next" ? styles.next : styles.later]}>
      <Text style={styles.text}>{t("story.play")}</Text>
      <PlayMark color={colors.ink} />
    </View>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    height: 28,
    paddingHorizontal: 10,
  },
  cleared: { backgroundColor: colors.player },
  next: { backgroundColor: colors.accent },
  later: { borderWidth: 3, borderColor: colors.ink },
  text: {
    fontFamily: fonts.pixelBold,
    fontSize: 13,
    letterSpacing: 2,
    color: colors.ink,
  },
});
