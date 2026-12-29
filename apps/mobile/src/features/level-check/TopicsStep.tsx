import { LEVEL_CHECK } from "@fluency-arcade/core/config/game";
import type { Topic } from "@fluency-arcade/core/packs/topics";
import { type ComponentRef, type Ref, useRef } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { PixelArt } from "@/components/ui/PixelArt";
import { PixelButton } from "@/components/ui/PixelButton";
import { usePlaySound } from "@/features/sound/usePlaySound";
import { groupProps, pressedProps } from "@/lib/ariaProps";
import { onePress } from "@/lib/onePress";
import { useFirstFocus } from "@/lib/useFirstFocus";
import { useKey } from "@/lib/useKey";
import { useWide } from "@/lib/WideScreen";
import { BORDER, colors, fonts, pixelShadow } from "@/theme/theme";

import { useTileStyles } from "./AnswerTile";
import { TICK } from "./BandTile";
import { levelStyles } from "./levelStyles";
import { useCheckKeys } from "./useCheckKeys";

/**
 * TOPICS YOU KNOW? (#1039, the web's #996), after the result's START
 * PLAYING: the pack's offered topics as tiles, two to a row as WHERE ARE
 * YOU? lays its tiles out, each tapped on and off as a band's tiles are, at
 * most `maxTopics`; then SKIP, or CHECK for a band of each. On a desktop
 * number keys pick tiles (0 is the tenth), Enter is CHECK and Escape is SKIP.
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
  const { wide, tiles, go, heading: wideHeading } = useTileStyles();
  const group = useRef<ComponentRef<typeof View>>(null);
  const first = useFirstFocus(useWide() !== null);
  const full = picked.length >= LEVEL_CHECK.maxTopics;
  const heading = t("levelCheck.topicsHeading");
  const canCheck = picked.length > 0 && !busy;
  const button = [levelStyles.go, go, wide ? styles.wideButton : styles.button];

  useCheckKeys(group, () => canCheck && onCheck(), onSkip);

  return (
    <>
      <Text
        accessibilityRole="header"
        style={[levelStyles.heading, levelStyles.screenHeading, wideHeading]}
      >
        {heading}
      </Text>
      <View
        ref={group}
        {...groupProps(heading)}
        style={[tiles, wide && styles.wideTiles]}
      >
        {offered.map((topic, i) => (
          <TopicTile
            key={topic}
            ref={i === 0 ? first : undefined}
            topic={topic}
            keyName={i < 10 ? String((i + 1) % 10) : null}
            on={picked.includes(topic)}
            disabled={full && !picked.includes(topic)}
            onPick={onPick}
          />
        ))}
      </View>
      <View style={wide ? styles.wideFoot : [styles.foot, go]}>
        <PixelButton
          variant="quiet"
          label={t("levelCheck.skip")}
          disabled={busy}
          onPress={onSkip}
          style={button}
          labelStyle={levelStyles.goLabel}
        />
        <PixelButton
          label={t("levelCheck.check")}
          disabled={!canCheck}
          onPress={onePress(onCheck)}
          style={button}
          labelStyle={levelStyles.goLabel}
        />
      </View>
    </>
  );
}

/** One topic, tapped on and off, or by its number key on a desktop. */
function TopicTile({
  ref,
  topic,
  keyName,
  on,
  disabled,
  onPick,
}: {
  ref?: Ref<ComponentRef<typeof View>>;
  topic: Topic;
  /** Null past the tenth, which has no key. */
  keyName: string | null;
  on: boolean;
  /** Not picked, with as many as can be picked already. */
  disabled: boolean;
  onPick: (topic: Topic) => void;
}) {
  const t = useTranslations();
  const playSound = usePlaySound();
  const { wide } = useTileStyles();
  const keyed = useWide() !== null && keyName !== null;
  const pick = () => {
    playSound("toggle");
    onPick(topic);
  };

  useKey(keyName ?? "", pick, keyed && !disabled);

  return (
    <Pressable
      ref={ref}
      accessibilityRole="button"
      {...pressedProps(on)}
      aria-disabled={disabled}
      disabled={disabled}
      onPress={pick}
      style={({ hovered }) => [
        styles.tile,
        wide && styles.wideTile,
        wide && hovered && !disabled && !on && styles.hover,
        on && styles.tileOn,
        disabled && styles.tileOff,
      ]}
    >
      <Text numberOfLines={2} style={[styles.name, wide && styles.wideName]}>
        {t(`topics.names.${topic}`)}
      </Text>
      {/* Always there, so a tap never rewraps the name and the tile keeps its size. */}
      <View style={!on && styles.tickOff}>
        <PixelArt rows={TICK} px={2} color={colors.ink} />
      </View>
    </Pressable>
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
  wideTiles: { gap: 16 },
  wideTile: { gap: 10, paddingHorizontal: 20 },
  hover: { borderColor: colors.accent },
  wideName: { fontSize: 17, lineHeight: 21, letterSpacing: 2 },
  wideFoot: { flexDirection: "row", gap: 16 },
  wideButton: { alignSelf: "auto" },
});
