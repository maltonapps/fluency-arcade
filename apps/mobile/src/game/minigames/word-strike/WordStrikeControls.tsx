import { isWrongScript } from "@fluency-arcade/core/lib/script";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { Animated, StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { PixelButton } from "@/components/ui/PixelButton";
import { type TypingField, TypingInput } from "@/components/ui/TypingInput";
import { useBoardStyles } from "@/features/duel/boardStyles";
import type { ControlsProps } from "@/game/controlsProps";
import { answerInput, PLAIN_TEXT } from "@/game/minigames/shared/answerInput";
import { langProps } from "@/lib/langProps";
import { keyframes } from "@/lib/pixelSteps";
import { useAnnounce } from "@/lib/useAnnounce";
import { useAnswerSizes } from "@/lib/useAnswerSizes";
import { useReduceMotion } from "@/lib/useReduceMotion";
import { useSpriteClock } from "@/lib/useSpriteClock";
import { useWide } from "@/lib/WideScreen";
import { colors, fonts } from "@/theme/theme";

/** The web keyboard's `shake`: 300 ms side to side, settled from 83%. */
const SHAKE = {
  ms: 300,
  ...keyframes([0, 0.17, 0.33, 0.5, 0.67, 0.83, 1]),
};
const SHAKE_X = [0, -6, 6, -4, 4, 0, 0];

/** Word Strike's answer input and GO, with the wrong-keyboard hint under them. The input shakes on each answer caught on the wrong keyboard. */
export function WordStrikeControls({ round, phase, onSubmit }: ControlsProps) {
  const t = useTranslations();
  const { height, gap } = useAnswerSizes();
  const board = useBoardStyles();
  const inputRef = useRef<TypingField>(null);
  // What is typed for this prompt, and how many answers were caught on the
  // wrong keyboard; a new prompt starts empty at 0.
  const [typed, setTyped] = useState({ promptId: "", text: "", tries: 0 });
  // The countdown's typing is its own, cleared when the first prompt shows.
  const promptId = phase === "countdown" ? "countdown" : round.promptId;
  const current = typed.promptId === promptId;
  const text = current ? typed.text : "";
  const tries = current ? typed.tries : 0;
  const { script, name: language, code, dir } = round.answerLang;
  const inGame = phase !== "idle";

  // The keyboard opens on START (the countdown), so the board has settled
  // above it before the first prompt shows, and stays open between rounds.
  useEffect(() => {
    if (inGame) {
      inputRef.current?.focus();
    }
  }, [inGame]);

  const hint =
    tries > 0 && phase === "playing"
      ? t("switchKeyboard", { language })
      : undefined;

  useAnnounce(hint);

  const submit = (answer: string) => {
    if (phase !== "playing" || !answer.trim()) {
      return;
    }

    // Not sent or counted: the fuse keeps burning, so it can't pause a round.
    if (isWrongScript(answer, script)) {
      setTyped({ promptId, text: answer, tries: tries + 1 });

      return;
    }

    onSubmit(answer);
  };

  // The input is never disabled: Android won't open the keyboard for an input
  // that turns editable as it takes focus. Before START it just stays empty
  // (a desktop's is disabled, as the website's),
  // and the countdown's typing is cleared by the first prompt.
  const type = (next: string) => {
    if (inGame) {
      setTyped({
        promptId,
        text: next,
        tries: isWrongScript(next, script) ? tries : 0,
      });
    }
  };

  return (
    <View>
      <View style={[styles.row, { gap }]}>
        <ShakeField shakes={hint ? tries : 0}>
          <TypingInput
            ref={inputRef}
            freshKey={inGame ? promptId : undefined}
            disabled={board !== null && !inGame}
            accessibilityLabel={t("inputLabel")}
            {...langProps(code)}
            value={text}
            onChangeText={type}
            // The keyboard's own text: a fast typist's Enter can land before the last letter is in state.
            onSubmitEditing={(e) => submit(e.nativeEvent.text)}
            placeholder={t("hintTypeIn", { language })}
            placeholderTextColor={board?.placeholder ?? colors.muted}
            // START AGAIN mounts the input mid-game: the native prop opens the keyboard with it.
            autoFocus={inGame}
            {...PLAIN_TEXT}
            style={[
              answerInput,
              styles.input,
              { height, writingDirection: dir },
              board?.input,
            ]}
          />
        </ShakeField>
        {/* The answer's own keyboard key also sends it; GO is for a thumb already on the board. */}
        <PixelButton
          label={t("go")}
          silent
          disabled={phase !== "playing"}
          onPress={() => submit(text)}
          // As tall as the box beside it.
          style={[styles.go, { minHeight: height }, board?.send]}
          labelStyle={board?.sendLabel}
        />
      </View>
      {hint && <KeyboardHint hint={hint} />}
    </View>
  );
}

/** Under the answer row: the answer was typed on the wrong keyboard. */
function KeyboardHint({ hint }: { hint: string }) {
  const wide = useWide() !== null;

  return (
    <Text
      accessibilityLiveRegion="polite"
      style={[styles.hint, wide && styles.wideHint]}
    >
      {hint}
    </Text>
  );
}

/** The answer input's room in the row, shaking on each new `shakes` above 0; still with Reduce Motion. */
function ShakeField({
  shakes,
  children,
}: {
  shakes: number;
  children: ReactNode;
}) {
  const reduceMotion = useReduceMotion();
  const clock = useSpriteClock({
    ms: SHAKE.ms,
    easing: SHAKE.easing,
    still: reduceMotion || shakes === 0,
    once: true,
    replay: shakes,
    rest: "end",
  });
  const translateX = clock.interpolate({
    inputRange: SHAKE.inputRange,
    outputRange: SHAKE_X,
  });

  return (
    <Animated.View style={[styles.field, { transform: [{ translateX }] }]}>
      {children}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row" },
  go: { paddingVertical: 0 },
  field: { flex: 1, minWidth: 0 },
  input: { flex: 1 },
  hint: {
    marginTop: 6,
    fontFamily: fonts.words,
    fontSize: 14,
    color: colors.wrongInk,
  },
  wideHint: { marginTop: 8 },
});
