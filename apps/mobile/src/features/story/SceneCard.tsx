import type { SceneState } from "@fluency-arcade/core/features/story/sceneList";
import { sceneWordIds } from "@fluency-arcade/core/features/story/scenes";
import { langText } from "@fluency-arcade/core/game/types";
import { getPackShell } from "@fluency-arcade/core/packs/index";
import type { Scene } from "@fluency-arcade/core/packs/types";
import { useRouter } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { LangText } from "@/components/LangText";
import { LockedPress } from "@/features/premium/LockedPress";
import { LockIcon } from "@/features/premium/LockIcon";
import { BORDER, colors, fonts, pixelShadow } from "@/theme/theme";

import { SceneChip } from "./SceneChip";
import { SceneIcon } from "./StoryGlyphs";

/** A scene's name on its card. */
export const SCENE_NAME = { fontSize: 14, letterSpacing: 1 } as const;

/**
 * One scene on the list (board St57BScenes): its icon, names and counts, and
 * its chip. It opens the scene's page; a premium story locked for a free
 * account is greyed, with the web's lock, and opens the premium screen
 * (#1471).
 */
export function SceneCard({
  packId,
  scene,
  number,
  state,
  textWidth,
}: {
  packId: string;
  scene: Scene;
  number: number;
  state: SceneState;
  /** The least room its texts take before the chip drops to a row of its own. */
  textWidth: number;
}) {
  const t = useTranslations();
  const router = useRouter();
  const { target } = getPackShell(packId).meta;
  // The app has no guests (ADR 0008), so every lock is premium's.
  const locked = state === "premium" || state === "locked";
  const counts = t("story.counts", {
    lines: scene.lines.length,
    words: sceneWordIds(scene).length,
  });
  const label = `${t("story.sceneNumber", { n: number })}. ${scene.name}. ${counts}`;
  const face = (
    <>
      <View style={styles.art}>
        <SceneIcon
          icon={scene.icon}
          px={5}
          color={locked ? colors.muted : colors.rival}
          detail={colors.night}
        />
      </View>
      <View style={[styles.text, { minWidth: textWidth }]}>
        <Text style={[styles.name, locked && styles.lockedText]}>
          {scene.name.toUpperCase()}
        </Text>
        <Text
          numberOfLines={2}
          style={[styles.meta, locked && styles.lockedText]}
        >
          <LangText t={langText(target, scene.target)} />
          {` · ${counts}`}
        </Text>
      </View>
      <View style={styles.chip}>
        {locked ? (
          <LockIcon px={4} color={colors.line} />
        ) : (
          <SceneChip state={state} />
        )}
      </View>
    </>
  );

  if (locked) {
    return (
      <LockedPress name={label} style={[styles.card, styles.locked]}>
        {face}
      </LockedPress>
    );
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={() => router.push(`/story/${scene.id}`)}
      style={({ pressed }) => [
        styles.card,
        state === "next" && styles.next,
        pressed && styles.pressed,
      ]}
    >
      {face}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 12,
    minHeight: 84,
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: colors.board,
    borderWidth: BORDER,
    borderColor: colors.ink,
    boxShadow: pixelShadow(8),
  },
  // The first scene not cleared yet.
  next: {
    borderColor: colors.accent,
    boxShadow: pixelShadow(8, colors.accent),
  },
  // The web's `.sceneLocked`.
  locked: {
    backgroundColor: colors.tile,
    borderColor: colors.softInk,
    boxShadow: "none",
  },
  lockedText: { color: colors.line },
  // Pressed in: the card moves onto its shadow.
  pressed: { transform: [{ translateX: 2 }, { translateY: 2 }] },
  art: {
    alignItems: "center",
    justifyContent: "center",
    width: 56,
    height: 56,
    backgroundColor: colors.night,
  },
  text: { flex: 1, gap: 4 },
  // At the card's end on a row of its own too.
  chip: { marginLeft: "auto" },
  name: {
    fontFamily: fonts.pixelBold,
    ...SCENE_NAME,
    color: colors.ink,
  },
  meta: { fontFamily: fonts.words, fontSize: 15, color: colors.softInk },
});
