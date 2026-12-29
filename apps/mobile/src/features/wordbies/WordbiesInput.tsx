import type { WordbiesPhase } from "@fluency-arcade/core/features/wordbies/wordbies";
import type { AnswerLang } from "@fluency-arcade/core/game/types";
import { isWrongScript } from "@fluency-arcade/core/lib/script";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { Animated, StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import type { TypingField } from "@/components/ui/TypingInput";
import { useBoardStyles } from "@/features/duel/boardStyles";
import { langProps } from "@/lib/langProps";
import { useAnnounce } from "@/lib/useAnnounce";
import { useAnswerSizes } from "@/lib/useAnswerSizes";
import { useReduceMotion } from "@/lib/useReduceMotion";
import { useWide } from "@/lib/WideScreen";
import { colors, fonts } from "@/theme/theme";

import { AnswerBox, EnterButton } from "./AnswerBox";
import {
  besideLocked,
  LockBar,
  Locked,
  StruckAnswer,
  useShake,
} from "./WrongAnswer";

interface WordbiesInputProps {
  phase: WordbiesPhase;
  answerLang: AnswerLang;
  /** Counts wrong answers: each one replays the shake and the lock. */
  wrongKey: number;
  /** The wrong answer, shown struck over the field while it is locked; null otherwise. */
  struck: string | null;
  /** Keeps the strip's height while the box sits over it (`PicksRoom`); nothing where the box has its own. */
  room: ReactNode;
  /** Counts answers judged this run, right or wrong: each one empties the field. */
  answered: number;
  /** Sends an answer to be judged; one sent during a wrong answer's stun is ignored. */
  onAnswer: (given: string) => void;
}

/** What is typed for the answer due, whether its last Enter was on the wrong keyboard, and typing and entering it. */
function useEntry({
  phase,
  answered,
  script,
  onAnswer,
}: Pick<WordbiesInputProps, "phase" | "answered" | "onAnswer"> &
  Pick<AnswerLang, "script">) {
  // Each judged answer (and GO, after the countdown's typing) starts a new
  // entry, empty: the field's text is derived from it, as Word Strike's is
  // from its prompt, so React always sends the empty text to the native field.
  const entry = `${phase}:${answered}`;
  const [typed, setTyped] = useState({ entry, text: "", caught: false });
  const current = typed.entry === entry;
  const caught = current && typed.caught;

  const type = (text: string) =>
    setTyped({ entry, text, caught: caught && isWrongScript(text, script) });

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

  return { text: current ? typed.text : "", caught, type, enter };
}

/**
 * The one answer input under the scene (`Wd53AApp`), across the row's full
 * width (round 66, `Ar66AFourPhone`): faded until START, its border and
 * caret in the focus colour while it has focus (as the web's, #872). The
 * keyboard's Enter sends what is typed and clears it, and the keyboard stays
 * up. A wrong answer shakes it and locks it for the stun, struck in the box
 * (round 68; what is typed meanwhile waits under it), with LOCKED as a tag over the row's top edge; an answer on the wrong keyboard is caught as
 * in Word Strike, with the switch-keyboard hint, and isn't sent. On a desktop LOCKED and ENTER are
 * beside the box, as on the website.
 */
export function WordbiesInput({
  phase,
  answerLang,
  wrongKey,
  struck,
  answered,
  room,
  onAnswer,
}: WordbiesInputProps) {
  const t = useTranslations();
  const { height } = useAnswerSizes();
  const wide = useWide() !== null;
  const board = useBoardStyles();
  const reduceMotion = useReduceMotion();
  const shake = useShake(wrongKey, reduceMotion);
  const inputRef = useRef<TypingField>(null);
  const { name: language, code, dir } = answerLang;
  const inGame = phase === "countdown" || phase === "playing";
  const { text, caught, type, enter } = useEntry({
    phase,
    answered,
    script: answerLang.script,
    onAnswer,
  });
  const hint = caught ? t("switchKeyboard", { language }) : undefined;

  useAnnounce(hint);

  // The keyboard opens on START (the countdown), so the scene has settled
  // above it before the first Wordbie walks in.
  useEffect(() => {
    if (inGame) {
      inputRef.current?.focus();
    }
  }, [inGame]);

  return (
    <>
      <View>
        {room}
        {/* The same slot with or without the room, so GO keeps the input and its focus. */}
        <View style={[Boolean(room) && styles.overRoom, wide && besideLocked]}>
          <Animated.View
            style={[
              styles.field,
              wide && styles.wideField,
              { transform: [{ translateX: shake }] },
            ]}
          >
            <AnswerBox
              ref={inputRef}
              idle={!inGame}
              // START moves the focus to it.
              freshKey={inGame ? "run" : undefined}
              disabled={wide && !inGame}
              accessibilityLabel={t("inputLabel")}
              {...langProps(code)}
              value={text}
              onChangeText={type}
              // The keyboard's own text: a fast typist's Enter can land before the last letter is in state.
              onSubmitEditing={(e) => enter(e.nativeEvent.text)}
              placeholder={t("hintTypeIn", { language })}
              placeholderTextColor={board?.placeholder ?? colors.muted}
              // Play again mounts the input mid-game: the native prop opens the keyboard with it.
              autoFocus={inGame}
              style={[{ height, writingDirection: dir }, board?.input]}
            />
            {struck !== null && (
              <StruckAnswer t={{ text: struck, lang: code, dir }} />
            )}
            {wrongKey > 0 && <LockBar key={wrongKey} still={reduceMotion} />}
          </Animated.View>
          {wrongKey > 0 && <Locked key={wrongKey} />}
          <EnterButton
            disabled={phase !== "playing"}
            onPress={() => enter(text)}
          />
        </View>
      </View>
      {hint && <KeyboardHint hint={hint} />}
    </>
  );
}

/** Under the answer row: the answer was typed on the wrong keyboard. */
const KeyboardHint = ({ hint }: { hint: string }) => (
  <Text
    accessibilityLiveRegion="polite"
    style={[styles.hint, useWide() && styles.wideHint]}
  >
    {hint}
  </Text>
);

const styles = StyleSheet.create({
  overRoom: { position: "absolute", inset: 0, justifyContent: "center" },
  field: { width: "100%" },
  wideField: { flex: 1 },
  hint: {
    marginTop: 6,
    fontFamily: fonts.words,
    fontSize: 14,
    color: colors.wrongInk,
  },
  wideHint: { marginTop: 8, letterSpacing: 1 },
});
