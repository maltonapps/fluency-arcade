import type { WordbiesPhase } from "@fluency-arcade/core/features/wordbies/wordbies";
import type { AnswerLang } from "@fluency-arcade/core/game/types";
import { isWrongScript } from "@fluency-arcade/core/lib/script";
import {
  type ComponentRef,
  type Ref,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  Animated,
  StyleSheet,
  Text,
  TextInput,
  type TextInputProps,
  View,
} from "react-native";
import { useTranslations } from "use-intl";

import { useAnnounce } from "@/lib/useAnnounce";
import { useAnswerSizes } from "@/lib/useAnswerSizes";
import { useReduceMotion } from "@/lib/useReduceMotion";
import { BORDER, colors, fonts } from "@/theme/theme";

import { LockBar, Locked, StruckAnswer, useShake } from "./WrongAnswer";

/** An answer is typed as it is: nothing capitalised, corrected or filled in. */
const PLAIN_TEXT = {
  autoCapitalize: "none",
  autoCorrect: false,
  spellCheck: false,
  autoComplete: "off",
  returnKeyType: "go",
} as const;

interface WordbiesInputProps {
  phase: WordbiesPhase;
  answerLang: AnswerLang;
  /** Counts wrong answers: each one replays the shake and the lock. */
  wrongKey: number;
  /** The wrong answer, shown struck over the field while it is locked; null otherwise. */
  struck: string | null;
  /** Counts answers judged this run, right or wrong: each one empties the field. */
  answered: number;
  /** Sends an answer to be judged; one sent during a wrong answer's stun is ignored. */
  onAnswer: (given: string) => void;
}

/**
 * The one answer input under the scene (`Wd53AApp`), across the row's full
 * width (round 66, `Ar66AFourPhone`): faded until START, its border and
 * caret in the focus colour while it has focus (as the web's, #872). The
 * keyboard's Enter sends what is typed and clears it, and the keyboard stays
 * up. A wrong answer shakes it and locks it for the stun, struck in the box
 * (round 68; what is typed meanwhile waits under it), with LOCKED as a tag over the row's top edge; an answer on the wrong keyboard is caught as
 * in Word Strike, with the switch-keyboard hint, and isn't sent.
 */
export function WordbiesInput({
  phase,
  answerLang,
  wrongKey,
  struck,
  answered,
  onAnswer,
}: WordbiesInputProps) {
  const t = useTranslations();
  const { height } = useAnswerSizes();
  const reduceMotion = useReduceMotion();
  const shake = useShake(wrongKey, reduceMotion);
  const inputRef = useRef<ComponentRef<typeof TextInput>>(null);
  // What is typed for this entry, and whether its last Enter was on the
  // wrong keyboard. Each judged answer (and GO, after the countdown's
  // typing) starts a new entry, empty: the field's text is derived from it,
  // as Word Strike's is from its prompt, so React always sends the empty
  // text to the native field.
  const entry = `${phase}:${answered}`;
  const [typed, setTyped] = useState({ entry, text: "", caught: false });
  const current = typed.entry === entry;
  const text = current ? typed.text : "";
  const caught = current && typed.caught;
  const { script, name: language, code, dir } = answerLang;
  const inGame = phase === "countdown" || phase === "playing";
  const hint = caught ? t("switchKeyboard", { language }) : undefined;

  useAnnounce(hint);

  // The keyboard opens on START (the countdown), so the scene has settled
  // above it before the first Wordbie walks in.
  useEffect(() => {
    if (inGame) {
      inputRef.current?.focus();
    }
  }, [inGame]);

  const enter = (answer: string) => {
    if (phase !== "playing" || !answer.trim()) {
      return;
    }

    // Not judged: the field keeps the answer, with the switch-keyboard hint.
    if (isWrongScript(answer, script)) {
      setTyped({ entry, text: answer, caught: true });

      return;
    }

    onAnswer(answer);
  };

  return (
    <>
      <View>
        <Animated.View
          style={[styles.field, { transform: [{ translateX: shake }] }]}
        >
          <AnswerBox
            ref={inputRef}
            idle={!inGame}
            accessibilityLabel={t("inputLabel")}
            accessibilityLanguage={code}
            value={text}
            onChangeText={(next) =>
              setTyped({
                entry,
                text: next,
                caught: caught && isWrongScript(next, script),
              })
            }
            // The keyboard's own text: a fast typist's Enter can land before the last letter is in state.
            onSubmitEditing={(e) => enter(e.nativeEvent.text)}
            placeholder={t("hintTypeIn", { language })}
            // Play again mounts the input mid-game: the native prop opens the keyboard with it.
            autoFocus={inGame}
            style={{ height, writingDirection: dir }}
          />
          {struck !== null && (
            <StruckAnswer t={{ text: struck, lang: code, dir }} />
          )}
          {wrongKey > 0 && <LockBar key={wrongKey} still={reduceMotion} />}
        </Animated.View>
        {wrongKey > 0 && <Locked key={wrongKey} />}
      </View>
      {hint && (
        <Text accessibilityLiveRegion="polite" style={styles.hint}>
          {hint}
        </Text>
      )}
    </>
  );
}

/**
 * The answer box: faded until START (`idle`), but not `editable={false}`,
 * which on Android loses the focus START gives it; its border and caret in
 * the focus colour while it has focus (#872). Enter sends the answer and the
 * keyboard stays up.
 */
function AnswerBox({
  ref,
  idle,
  style,
  ...props
}: TextInputProps & {
  ref: Ref<ComponentRef<typeof TextInput>>;
  idle: boolean;
}) {
  const [focused, setFocused] = useState(false);

  return (
    <TextInput
      ref={ref}
      {...props}
      {...PLAIN_TEXT}
      submitBehavior="submit"
      placeholderTextColor={colors.muted}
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
  field: { width: "100%" },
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
  hint: {
    marginTop: 6,
    fontFamily: fonts.words,
    fontSize: 14,
    color: colors.wrongInk,
  },
});
