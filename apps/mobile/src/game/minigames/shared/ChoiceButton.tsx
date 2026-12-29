import { CROSS_ROWS, TICK_ROWS } from "@fluency-arcade/core/config/pixelArt";
import type { ChoiceMark } from "@fluency-arcade/core/game/minigames/shared/choiceMark";
import type { ComponentProps, ComponentRef, Ref } from "react";
import {
  Pressable,
  type StyleProp,
  StyleSheet,
  Text,
  type TextStyle,
  View,
  type ViewStyle,
} from "react-native";

import { LangText } from "@/components/LangText";
import { PixelArt } from "@/components/ui/PixelArt";
import { useAnswerSizes } from "@/lib/useAnswerSizes";
import { useKey } from "@/lib/useKey";
import { useNarrow } from "@/lib/useNarrow";
import { useWide } from "@/lib/WideScreen";
import { BORDER, colors, fonts, pixelShadow } from "@/theme/theme";

/** Marks after an answer: the pick right or wrong, and the answer shown. */
const MARK_COLOR: Record<ChoiceMark, string> = {
  right: colors.player,
  wrong: colors.rival,
  reveal: colors.player,
};

interface ChoiceButtonProps {
  ref?: Ref<ComponentRef<typeof View>>;
  keyNumber?: number;
  t: ComponentProps<typeof LangText>["t"];
  mark: ChoiceMark | undefined;
  disabled: boolean;
  onPress: () => void;
  fitted?: boolean;
  barred?: boolean;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  readingStyle?: StyleProp<TextStyle>;
}

/**
 * One answer to pick, as the web's `ChoiceButton`: a pixel box with its
 * word, on its mark's colour once judged (round 68): a wrong pick struck on
 * red with a cross, the right answer shown beside it teal with a tick. Its word is shrunk to one line
 * (two with a reading) unless `fitted`, set to a size worked out to fit
 * (Dance-off's EASY), which wraps only between words; a browser can't shrink
 * it, so there `textStyle` and `readingStyle` have the size. As tall as an
 * answer box (#1306). `barred` greys one that can't be picked. On a desktop
 * its `keyNumber` is in its corner, and that key picks it.
 */
export function ChoiceButton({
  ref,
  keyNumber,
  t,
  mark,
  disabled,
  onPress,
  fitted = false,
  barred = false,
  style,
  textStyle,
  readingStyle,
}: ChoiceButtonProps) {
  const { height } = useAnswerSizes();
  const wide = useWide();
  const narrow = useNarrow() !== null;
  const inBrowser = narrow || wide !== null;
  const keyed = wide !== null && keyNumber !== undefined;

  useKey(String(keyNumber), onPress, keyed && !disabled);

  return (
    <Pressable
      ref={ref}
      accessibilityRole="button"
      aria-disabled={disabled}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed, hovered }) => [
        styles.choice,
        { minHeight: height },
        wide && styles.wide,
        wide && hovered && !disabled && styles.wideHover,
        style,
        narrow && !fitted && t.reading != null && styles.withReading,
        barred && styles.barred,
        mark && { backgroundColor: MARK_COLOR[mark] },
        pressed && styles.pressed,
      ]}
    >
      {keyed && (
        <Text aria-hidden style={styles.key}>
          {keyNumber}
        </Text>
      )}
      <LangText
        // Mounted afresh once struck: Android doesn't add the strike to a text already drawn.
        key={mark === "wrong" ? "struck" : "plain"}
        t={t}
        // A browser can't shrink a text itself, only cut it short.
        numberOfLines={
          fitted || inBrowser ? undefined : t.reading == null ? 1 : 2
        }
        adjustsFontSizeToFit={!fitted}
        readingStyle={readingStyle}
        style={[
          styles.text,
          inBrowser && styles.webText,
          textStyle,
          barred && styles.barredText,
          mark === "wrong" && styles.struck,
        ]}
      />
      {(mark === "wrong" || mark === "reveal") && (
        <View style={[styles.badge, wide && styles.wideBadge]}>
          <PixelArt
            rows={mark === "wrong" ? CROSS_ROWS : TICK_ROWS}
            px={wide ? 12 / 7 : 1.5}
            color={
              wide
                ? mark === "wrong"
                  ? colors.wrongInk
                  : colors.playerInk
                : colors.ink
            }
          />
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  choice: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 0,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 6,
    backgroundColor: colors.board,
    borderWidth: BORDER,
    borderColor: colors.ink,
    boxShadow: pixelShadow(4, colors.ink),
  },
  // As tall as a word and its reading at full size, so a long one, set smaller, moves nothing.
  withReading: { minHeight: 74 },
  // The website's desktop look.
  wide: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    backgroundColor: colors.white,
  },
  wideHover: { backgroundColor: colors.board },
  key: {
    position: "absolute",
    top: 2,
    start: 5,
    fontFamily: fonts.pixel,
    fontSize: 11,
    color: colors.muted,
  },
  wideBadge: { top: -9, end: -9, width: 24, height: 24 },
  pressed: { transform: [{ translateX: 2 }, { translateY: 2 }] },
  text: { fontSize: 24, color: colors.ink, textAlign: "center" },
  // No wider than its button, so a word too long for it breaks.
  webText: { maxWidth: "100%" },
  // As a disabled ALL GOOD (the web's `.choiceBarred`).
  barred: {
    backgroundColor: colors.line,
    boxShadow: pixelShadow(4, colors.muted),
  },
  barredText: { color: colors.muted },
  struck: { textDecorationLine: "line-through" },
  // On the corner, over the border and the gaps around it: 4 points in from the top, short of the word, and 4 out at the side, all the room Dance-off's strip has.
  badge: {
    position: "absolute",
    top: -12 - BORDER,
    end: -4 - BORDER,
    alignItems: "center",
    justifyContent: "center",
    width: 20,
    height: 20,
    backgroundColor: colors.board,
    borderWidth: 3,
    borderColor: colors.ink,
  },
});
