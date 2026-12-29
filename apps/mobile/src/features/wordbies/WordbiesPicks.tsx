import type { WordbiesState } from "@fluency-arcade/core/features/wordbies/wordbies";
import {
  picksFor,
  struckAnswer,
} from "@fluency-arcade/core/features/wordbies/wordbiesMatch";
import type { AnswerLang } from "@fluency-arcade/core/game/types";
import { type ComponentRef, useRef } from "react";
import { Animated, StyleSheet, View } from "react-native";
import { useTranslations } from "use-intl";

import { ChoiceButton } from "@/game/minigames/shared/ChoiceButton";
import { useChoiceFonts } from "@/game/minigames/shared/useChoiceFonts";
import { groupProps } from "@/lib/ariaProps";
import { useAnswerSizes } from "@/lib/useAnswerSizes";
import { useArrowFocus } from "@/lib/useArrowFocus";
import { useFirstFocus } from "@/lib/useFirstFocus";
import { useReduceMotion } from "@/lib/useReduceMotion";
import { useWide } from "@/lib/WideScreen";

import { besideLocked, Locked, lockedRoom, useShake } from "./WrongAnswer";

/** Four blank answers while no Wordbie walks. */
const BLANK = ["", "", "", ""] as const;

/** The reading of a pick that has none (or is blank): an empty line where picks carry one. */
const blankReading = (read: boolean) => (read ? " " : undefined);

/**
 * EASY under the scene (#1253, the web's PICK, #839): four answers for the
 * Wordbie closest to Stik, two by two as on the web's phone, picked by a
 * tap, and the next one's once it is gone; the keyboard stays closed. On a
 * desktop they are side by side, as on the website. A
 * wrong pick costs a heart and clears its Wordbie (#977); its four stay
 * for the stun, the pick struck on red with LOCKED over the row and the
 * row shaking, as a wrong typed answer does, and no right one is shown.
 */
export function WordbiesPicks({
  state,
  answerLang,
  read,
  onAnswer,
}: {
  state: WordbiesState;
  answerLang: AnswerLang;
  /** Whether picks carry a reading (`choicesRead`): a blank one keeps its line, so the row never changes height. */
  read: boolean;
  /** Sends a pick to be judged; one sent during a wrong pick's stun is ignored. */
  onAnswer: (given: string) => void;
}) {
  const t = useTranslations();
  const { gap } = useAnswerSizes();
  const wide = useWide() !== null;
  const shake = useShake(state.wrongKey, useReduceMotion());
  const front = picksFor(state);
  const row = useRef<ComponentRef<typeof View>>(null);

  useArrowFocus(row);

  return (
    <View style={wide && besideLocked}>
      <Animated.View
        ref={row}
        {...groupProps(t("wordbies.picksLabel"))}
        style={[
          styles.row,
          wide && styles.oneRow,
          { gap },
          // Faded until START, as the input is.
          state.phase === "idle" && styles.idle,
          { transform: [{ translateX: shake }] },
        ]}
      >
        <Picks
          // Mounted afresh for each Wordbie, so the keys start on its first.
          key={front?.id}
          front={front}
          live={state.phase === "playing" && front != null}
          struck={struckAnswer(state)}
          locks={state.wrongKey > 0}
          answerLang={answerLang}
          read={read}
          onAnswer={onAnswer}
        />
      </Animated.View>
      {state.wrongKey > 0 && <Locked key={state.wrongKey} />}
    </View>
  );
}

/** One Wordbie's four answers, blank while none walks. On a desktop keys 1 to 4 pick them and the first has the focus, for the arrows. */
function Picks({
  front,
  live,
  struck,
  locks,
  answerLang: { code, dir },
  read,
  onAnswer,
}: {
  front: ReturnType<typeof picksFor>;
  live: boolean;
  /** The wrong pick, while it is struck. */
  struck: string | null;
  /** LOCKED takes some of the row, on a desktop. */
  locks: boolean;
  answerLang: AnswerLang;
  read: boolean;
  onAnswer: (given: string) => void;
}) {
  const t = useTranslations();
  const wide = useWide() !== null;
  const first = useFirstFocus(live && wide);
  const type = useChoiceFonts(
    front?.round.options ?? [],
    front?.round.readings,
    wide ? 4 : 2,
    locks ? lockedRoom(t("wordbies.locked")) : 0,
  );

  return (front?.round.options ?? BLANK).map((option, i) => (
    <ChoiceButton
      key={i}
      ref={i === 0 ? first : undefined}
      keyNumber={i + 1}
      t={{
        text: front ? option : " ",
        lang: code,
        dir,
        reading: front?.round.readings?.[option] ?? blankReading(read),
      }}
      mark={front && option === struck ? "wrong" : undefined}
      disabled={!live}
      onPress={() => onAnswer(option)}
      style={!wide && styles.pick}
      textStyle={type && { fontSize: type.option }}
      readingStyle={type && { fontSize: type.reading }}
    />
  ));
}

/**
 * EASY's four, blank and unseen, under a typed ready screen's input (#1253,
 * the web's `TypedStrip`): the strip keeps the picks' height at every
 * difficulty, so stepping the chip moves nothing.
 */
export function PicksRoom({
  answerLang,
  read,
}: {
  answerLang: AnswerLang;
  read: boolean;
}) {
  const { gap } = useAnswerSizes();
  const wide = useWide() !== null;

  return (
    <View
      style={[styles.row, wide && styles.oneRow, { gap }, styles.unseen]}
      pointerEvents="none"
      aria-hidden
    >
      {BLANK.map((_, i) => (
        <ChoiceButton
          key={i}
          t={{
            text: " ",
            lang: answerLang.code,
            dir: answerLang.dir,
            reading: blankReading(read),
          }}
          mark={undefined}
          disabled
          onPress={() => undefined}
          style={!wide && styles.pick}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", flexWrap: "wrap" },
  // A desktop's four side by side, LOCKED beside them once one is wrong.
  oneRow: { flex: 1, flexWrap: "nowrap" },
  // Two to a row: wider than a third of it, so the third wraps.
  pick: { flexBasis: "40%" },
  idle: { opacity: 0.6 },
  unseen: { opacity: 0 },
});
