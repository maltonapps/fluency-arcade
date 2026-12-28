import { CROSS_ROWS, TICK_ROWS } from "@fluency-arcade/core/config/pixelArt";
import type { ChoiceMark } from "@fluency-arcade/core/game/minigames/shared/choiceMark";
import type { ComponentProps } from "react";
import {
  Pressable,
  type StyleProp,
  StyleSheet,
  type TextStyle,
  View,
  type ViewStyle,
} from "react-native";

import { LangText } from "@/components/LangText";
import { PixelArt } from "@/components/ui/PixelArt";
import { useAnswerSizes } from "@/lib/useAnswerSizes";
import { BORDER, colors, pixelShadow } from "@/theme/theme";

/** Marks after an answer: the pick right or wrong, and the answer shown. */
const MARK_COLOR: Record<ChoiceMark, string> = {
  right: colors.player,
  wrong: colors.rival,
  reveal: colors.player,
};

/**
 * One answer to pick, as the web's `ChoiceButton`: a pixel box with its
 * word, on its mark's colour once judged (round 68): a wrong pick struck on
 * red with a cross, the right answer shown beside it teal with a tick. Its word is shrunk to one line
 * (two with a reading) unless `fitted`, set to a size worked out to fit
 * (Dance-off's EASY), which wraps only between words. As tall as an
 * answer box (#1306). `barred` greys one that can't be picked.
 */
export function ChoiceButton({
  t,
  mark,
  disabled,
  onPress,
  fitted = false,
  barred = false,
  style,
  textStyle,
}: {
  t: ComponentProps<typeof LangText>["t"];
  mark: ChoiceMark | undefined;
  disabled: boolean;
  onPress: () => void;
  fitted?: boolean;
  barred?: boolean;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
}) {
  const { height } = useAnswerSizes();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.choice,
        { minHeight: height },
        style,
        barred && styles.barred,
        mark && { backgroundColor: MARK_COLOR[mark] },
        pressed && styles.pressed,
      ]}
    >
      <LangText
        // Mounted afresh once struck: Android doesn't add the strike to a text already drawn.
        key={mark === "wrong" ? "struck" : "plain"}
        t={t}
        numberOfLines={fitted ? undefined : t.reading == null ? 1 : 2}
        adjustsFontSizeToFit={!fitted}
        style={[
          styles.text,
          textStyle,
          barred && styles.barredText,
          mark === "wrong" && styles.struck,
        ]}
      />
      {(mark === "wrong" || mark === "reveal") && (
        <View style={styles.badge}>
          <PixelArt
            rows={mark === "wrong" ? CROSS_ROWS : TICK_ROWS}
            px={1.5}
            color={colors.ink}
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
  pressed: { transform: [{ translateX: 2 }, { translateY: 2 }] },
  text: { fontSize: 24, color: colors.ink, textAlign: "center" },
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
