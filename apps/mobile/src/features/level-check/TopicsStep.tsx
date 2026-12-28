import { LEVEL_CHECK } from "@fluency-arcade/core/config/game";
import type { Topic } from "@fluency-arcade/core/packs/topics";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { PixelArt } from "@/components/ui/PixelArt";
import { PixelButton } from "@/components/ui/PixelButton";
import { usePlaySound } from "@/features/sound/usePlaySound";
import { BORDER, colors, fonts, pixelShadow } from "@/theme/theme";

import { tileStyles } from "./AnswerTile";
import { TICK } from "./BandStep";
import { levelStyles } from "./levelStyles";

/**
 * TOPICS YOU KNOW? (#1039, the web's #996), after the result's START
 * PLAYING: the pack's offered topics as tiles, two to a row as WHERE ARE
 * YOU? lays its tiles out, each tapped on and off as a band's tiles are, at
 * most `maxTopics`; then SKIP, or CHECK for a band of each.
 */
export function TopicsStep({
  offered,
  picked,
  busy,
  onPick,
  onCheck,
  onSkip,
}: {
  offered: readonly Topic[];
  picked: readonly Topic[];
  /** Leaving, after SKIP: neither button does anything more. */
  busy: boolean;
  onPick: (topic: Topic) => void;
  onCheck: () => void;
  onSkip: () => void;
}) {
  const t = useTranslations();
  const playSound = usePlaySound();
  const full = picked.length >= LEVEL_CHECK.maxTopics;
  const heading = t("levelCheck.topicsHeading");

  return (
    <>
      <Text
        accessibilityRole="header"
        style={[levelStyles.heading, levelStyles.screenHeading]}
      >
        {heading}
      </Text>
      <View accessibilityLabel={heading} style={tileStyles.tiles}>
        {offered.map((topic) => {
          const on = picked.includes(topic);
          const disabled = full && !on;

          return (
            <Pressable
              key={topic}
              accessibilityRole="button"
              aria-selected={on}
              aria-disabled={disabled}
              disabled={disabled}
              onPress={() => {
                playSound("toggle");
                onPick(topic);
              }}
              style={[
                styles.tile,
                on && styles.tileOn,
                disabled && styles.tileOff,
              ]}
            >
              <Text numberOfLines={2} style={styles.name}>
                {t(`topics.names.${topic}`)}
              </Text>
              {/* Always there, so a tap never rewraps the name and the tile keeps its size. */}
              <View style={!on && styles.tickOff}>
                <PixelArt rows={TICK} px={2} color={colors.ink} />
              </View>
            </Pressable>
          );
        })}
      </View>
      <View style={[styles.foot, tileStyles.go]}>
        <PixelButton
          variant="quiet"
          label={t("levelCheck.skip")}
          disabled={busy}
          onPress={onSkip}
          style={[levelStyles.go, styles.button]}
          labelStyle={levelStyles.goLabel}
        />
        <PixelButton
          label={t("levelCheck.check")}
          disabled={busy || picked.length === 0}
          onPress={onCheck}
          style={[levelStyles.go, styles.button]}
          labelStyle={levelStyles.goLabel}
        />
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  tile: {
    // Two to a row: half the row, less half the gap.
    width: "47.5%",
    flexGrow: 1,
    height: 60,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 6,
    paddingHorizontal: 10,
    backgroundColor: colors.board,
    borderWidth: BORDER,
    borderColor: colors.ink,
    boxShadow: pixelShadow(6),
  },
  tileOn: { backgroundColor: colors.accent },
  tileOff: { opacity: 0.45 },
  tickOff: { opacity: 0 },
  name: {
    flexShrink: 1,
    fontFamily: fonts.pixelBold,
    fontSize: 13,
    lineHeight: 17,
    letterSpacing: 1,
    color: colors.ink,
  },
  foot: { flexDirection: "row", gap: 14 },
  button: { flex: 1 },
});
