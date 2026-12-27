import { useState } from "react";
import { Pressable, StyleSheet, useWindowDimensions, View } from "react-native";
import { useTranslations } from "use-intl";

import { CappedText } from "@/components/ui/CappedText";
import { PixelArt } from "@/components/ui/PixelArt";
import { usePlaySound } from "@/features/sound/usePlaySound";
import { textScaleIn } from "@/lib/narrowText";
import { colors, fonts, pixelShadow } from "@/theme/theme";

import { CHIP_ICONS, ICON_PX } from "./chipIcons";
import { HowToDialog } from "./HowToDialog";
import type { StepChip } from "./useChips";

/** What the widest row takes beside its two names: the chips' icons, edges and padding, ? and the gaps. */
const CHIPS_FIXED = 152;

/**
 * A game's row under START (#881, the web's #859, round 65 option A,
 * boards Rd65AU*Phone): the difficulty chip, which a tap steps, Wordbies'
 * language chip (round 75 option C, #1253), and ? for HOW TO PLAY (`steps`
 * and `rules`). Nothing in the row changes size as a chip steps: each is as
 * wide as its widest value, with dots for where it sits. The names grow
 * with the phone's text size only as far as the row stays on screen.
 */
export function ReadyChips({
  difficulty,
  language,
  steps,
  rules,
}: {
  difficulty: StepChip;
  /** The language answered in, for a game that has the choice (Wordbies). */
  language?: StepChip;
  steps: readonly string[];
  rules: readonly string[];
}) {
  const t = useTranslations();
  const [howToOpen, setHowToOpen] = useState(false);
  const playSound = usePlaySound();
  const press = (then: () => void) => () => {
    playSound("toggle");
    then();
  };

  return (
    <View
      accessibilityRole="toolbar"
      accessibilityLabel={t("readyChips.label")}
      style={styles.chips}
    >
      <Stepper
        chip={difficulty}
        icon="bars"
        onPress={press(difficulty.onStep)}
      />
      {language && (
        <Stepper
          chip={language}
          icon="speech"
          onPress={press(language.onStep)}
        />
      )}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t("readyChips.howToAria")}
        onPress={press(() => setHowToOpen(true))}
        style={({ pressed }) => [
          styles.chip,
          styles.help,
          pressed && styles.pressed,
        ]}
      >
        <PixelArt rows={CHIP_ICONS.help} px={ICON_PX} color={colors.ink} />
      </Pressable>
      {howToOpen && (
        <HowToDialog
          steps={steps}
          rules={rules}
          onClose={() => setHowToOpen(false)}
        />
      )}
    </View>
  );
}

/**
 * A chip a tap steps: every value in one column, only the chosen one with
 * height, so the chip keeps the widest one's width, with dots for where it
 * sits.
 */
function Stepper({
  chip,
  icon,
  onPress,
}: {
  chip: StepChip;
  icon: "bars" | "speech";
  onPress: () => void;
}) {
  const t = useTranslations();
  const maxScale = textScaleIn(useWindowDimensions().width, CHIPS_FIXED);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t("readyChips.chipAria", {
        label: chip.label,
        value: chip.names[chip.at] ?? "",
      })}
      onPress={onPress}
      style={({ pressed }) => [styles.chip, pressed && styles.pressed]}
    >
      <PixelArt rows={CHIP_ICONS[icon]} px={ICON_PX} color={colors.ink} />
      <View style={styles.values}>
        <View>
          {chip.names.map((name, i) => (
            <CappedText
              key={name}
              maxScale={maxScale}
              style={[styles.value, i !== chip.at && styles.off]}
            >
              {name}
            </CappedText>
          ))}
        </View>
        <View style={styles.dots}>
          {chip.names.map((name, i) => (
            <View
              key={name}
              style={[styles.dot, i === chip.at && styles.dotOn]}
            />
          ))}
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: "row", justifyContent: "center", gap: 6 },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    height: 44,
    paddingHorizontal: 8,
    backgroundColor: colors.board,
    borderWidth: 3,
    borderColor: colors.ink,
    boxShadow: pixelShadow(3, colors.ink),
  },
  help: { justifyContent: "center", width: 44, paddingHorizontal: 0 },
  // Pressed in: the chip moves onto its shadow.
  pressed: { transform: [{ translateX: 2 }, { translateY: 2 }] },
  value: {
    fontFamily: fonts.pixelBold,
    fontSize: 13,
    lineHeight: 14,
    letterSpacing: 1,
    color: colors.ink,
  },
  values: { gap: 4 },
  dots: { flexDirection: "row", gap: 3 },
  dot: { width: 5, height: 5, backgroundColor: colors.line },
  dotOn: { backgroundColor: colors.ink },
  // A value not chosen: it keeps its width in the column but takes no height.
  off: { height: 0, opacity: 0 },
});
