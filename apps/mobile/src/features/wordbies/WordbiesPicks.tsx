import type { WordbiesState } from "@fluency-arcade/core/features/wordbies/wordbies";
import {
  picksFor,
  struckAnswer,
} from "@fluency-arcade/core/features/wordbies/wordbiesMatch";
import type { AnswerLang } from "@fluency-arcade/core/game/types";
import { Animated, StyleSheet, View } from "react-native";
import { useTranslations } from "use-intl";

import { ChoiceButton } from "@/game/minigames/shared/ChoiceButton";
import { useChoiceFonts } from "@/game/minigames/shared/useChoiceFonts";
import { useAnswerSizes } from "@/lib/useAnswerSizes";
import { useReduceMotion } from "@/lib/useReduceMotion";

import { Locked, useShake } from "./WrongAnswer";

/** Four blank answers while no Wordbie walks. */
const BLANK = ["", "", "", ""] as const;

/** The reading of a pick that has none (or is blank): an empty line where picks carry one. */
const blankReading = (read: boolean) => (read ? " " : undefined);

/**
 * EASY under the scene (#1253, the web's PICK, #839): four answers for the
 * Wordbie closest to Stik, two by two as on the web's phone, picked by a
 * tap, and the next one's once it is gone; the keyboard stays closed. A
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
  const shake = useShake(state.wrongKey, useReduceMotion());
  const front = picksFor(state);
  const struck = struckAnswer(state);
  const live = state.phase === "playing" && front != null;
  const { code, dir } = answerLang;
  const type = useChoiceFonts(
    front?.round.options ?? [],
    front?.round.readings,
    2,
  );

  return (
    <View>
      <Animated.View
        accessibilityLabel={t("wordbies.picksLabel")}
        style={[
          styles.row,
          { gap },
          // Faded until START, as the input is.
          state.phase === "idle" && styles.idle,
          { transform: [{ translateX: shake }] },
        ]}
      >
        {(front?.round.options ?? BLANK).map((option, i) => (
          <ChoiceButton
            key={`${String(front?.id)}-${String(i)}`}
            t={{
              text: front ? option : " ",
              lang: code,
              dir,
              reading: front?.round.readings?.[option] ?? blankReading(read),
            }}
            mark={front && option === struck ? "wrong" : undefined}
            disabled={!live}
            onPress={() => onAnswer(option)}
            style={styles.pick}
            textStyle={type && { fontSize: type.option }}
            readingStyle={type && { fontSize: type.reading }}
          />
        ))}
      </Animated.View>
      {state.wrongKey > 0 && <Locked key={state.wrongKey} />}
    </View>
  );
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

  return (
    <View
      style={[styles.row, { gap }, styles.unseen]}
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
          style={styles.pick}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", flexWrap: "wrap" },
  // Two to a row: wider than a third of it, so the third wraps.
  pick: { flexBasis: "40%" },
  idle: { opacity: 0.6 },
  unseen: { opacity: 0 },
});
