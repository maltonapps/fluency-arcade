import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { useTranslations } from "use-intl";

import { PixelButton } from "@/components/ui/PixelButton";
import {
  TypingInput,
  type TypingInputProps,
} from "@/components/ui/TypingInput";
import { PLAIN_TEXT } from "@/game/minigames/shared/answerInput";
import { KEEPS_FOCUS } from "@/lib/keepsFocus";
import { useAnswerSizes } from "@/lib/useAnswerSizes";
import { useKeysShown } from "@/lib/useKeysShown";
import { BORDER, colors, fonts } from "@/theme/theme";

/** ENTER beside a desktop's answer box, which sends it as the key does and leaves the cursor in it; none on a touch screen, which has no key to point at. */
export function EnterButton({
  disabled,
  onPress,
}: {
  disabled: boolean;
  onPress: () => void;
}) {
  const t = useTranslations();
  const { height } = useAnswerSizes();

  return (
    useKeysShown() && (
      <View {...KEEPS_FOCUS}>
        <PixelButton
          variant="quiet"
          silent
          label={t("wordbies.enterKey")}
          accessibilityLabel={t("wordbies.enterAria")}
          disabled={disabled}
          onPress={onPress}
          style={[styles.enterBox, { height }]}
          labelStyle={styles.enter}
        />
      </View>
    )
  );
}

/**
 * The answer box: faded until START (`idle`), but not `editable={false}`,
 * which on Android loses the focus START gives it; its border and caret in
 * the focus colour while it has focus (#872). Enter sends the answer and the
 * keyboard stays up.
 */
export function AnswerBox({
  ref,
  idle,
  style,
  ...props
}: TypingInputProps & {
  idle: boolean;
}) {
  const [focused, setFocused] = useState(false);

  return (
    <TypingInput
      ref={ref}
      {...props}
      {...PLAIN_TEXT}
      cursorColor={colors.player}
      selectionColor={colors.player}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      style={[
        styles.input,
        // A tap on the faded box before START doesn't make it look ready.
        focused && !idle && styles.inputFocused,
        idle && styles.inputIdle,
        style,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  // Never faded, as today's website: it is quiet already.
  enterBox: { opacity: 1 },
  enter: { fontSize: 18, letterSpacing: 2, color: colors.muted },
  // An answer box's height (#1306) with 20px text, as the web's on a phone.
  input: {
    paddingHorizontal: 14,
    paddingVertical: 0,
    fontFamily: fonts.words,
    fontSize: 20,
    color: colors.ink,
    backgroundColor: colors.board,
    borderWidth: BORDER,
    borderColor: colors.ink,
  },
  inputFocused: { borderColor: colors.player },
  inputIdle: { opacity: 0.6 },
});
