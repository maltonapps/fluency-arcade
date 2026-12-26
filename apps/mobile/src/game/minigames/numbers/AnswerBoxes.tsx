import { printSound } from "@fluency-arcade/core/features/sound/arcadeDuelSounds";
import {
  isOpenBox,
  NUMBER_DIGITS,
  NUMBER_SEPARATOR,
  numberKindOf,
} from "@fluency-arcade/core/game/minigames/numbers/numberPrompts";
import {
  answeredDigits,
  typedDigits,
} from "@fluency-arcade/core/game/minigames/numbers/typedDigits";
import type {
  NumberKind,
  Outcome,
  Phase,
  Round,
} from "@fluency-arcade/core/game/types";
import { useState } from "react";
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useTranslations } from "use-intl";

import { usePlaySound } from "@/features/sound/usePlaySound";
import { BORDER, colors, fonts, pixelShadow } from "@/theme/theme";

/** The boxes' digit slots either side of the drawn colon or slash. */
const PAIR = NUMBER_DIGITS / 2;

/** How the boxes show the round: typing, served, or not (with what was typed struck on a wrong answer). */
type BoxState = "typing" | "right" | "wrong" | "struck";

/**
 * Ticket office's answer, on the ticket: one real `TextInput` with the
 * number pad, unseen over the boxes it is drawn as: four with the colon or
 * slash between for a time or a date, or one open box for a sum, a price or
 * a count, the same size whatever the answer (round 63, `Tk63Tickets`).
 * Digits fill left to right, the next box outlined, each with the printer's
 * tick; the keyboard's done key answers (on an iPhone, whose number pad has
 * none, DONE under the boxes). Once the round is over the boxes
 * turn green, or red with what was typed, struck on a wrong answer. It stays
 * mounted between rounds, so it keeps focus and the keyboard stays up.
 */
export function AnswerBoxes({
  round,
  roundNo,
  phase,
  outcome,
  onSubmit,
}: {
  round: Round;
  /** Which round this is, so each one starts empty. */
  roundNo: number;
  phase: Phase;
  outcome: Outcome | null;
  onSubmit: (answer: string) => void;
}) {
  const t = useTranslations();
  const playSound = usePlaySound();
  const [typed, setTyped] = useState({ roundNo, digits: "" });
  const digits = typed.roundNo === roundNo ? typed.digits : "";
  const kind = numberKindOf(round);
  const live = phase === "playing";
  const boxes: BoxState =
    live || !outcome
      ? "typing"
      : outcome.reason === "correct"
        ? "right"
        : outcome.reason === "wrong"
          ? "struck"
          : "wrong";

  const answer = () => {
    if (live && digits) {
      const answered = answeredDigits(digits, kind);

      setTyped({ roundNo, digits: answered });
      onSubmit(answered);
    }
  };

  const onChangeText = (value: string) => {
    // Between rounds the field keeps focus but takes nothing.
    if (!live) {
      return;
    }

    const clean = typedDigits(value, kind);
    const sound = printSound(digits, clean);

    if (sound) {
      playSound(sound);
    }

    setTyped({ roundNo, digits: clean });
  };

  return (
    <View>
      <Cells
        kind={kind}
        shown={digits}
        next={live ? digits.length : null}
        state={boxes}
      />
      <TextInput
        accessibilityLabel={t(`numbers.answerLabel.${kind}`)}
        value={digits}
        // A tap on the boxes would move the hidden caret; pin it to the end so digits fill left to right, as the web's keepCaretAtEnd does
        selection={{ start: digits.length, end: digits.length }}
        onChangeText={onChangeText}
        onSubmitEditing={answer}
        submitBehavior="submit"
        keyboardType="number-pad"
        returnKeyType="done"
        autoFocus
        caretHidden
        contextMenuHidden
        autoCorrect={false}
        style={styles.input}
      />
      {Platform.OS === "ios" && live && <DoneKey onPress={answer} />}
    </View>
  );
}

/** An iPhone's DONE under the boxes: its number pad has no return key. */
function DoneKey({ onPress }: { onPress: () => void }) {
  const t = useTranslations();

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.done, pressed && styles.donePressed]}
    >
      <Text style={styles.doneText}>{t("numbers.appDone")}</Text>
    </Pressable>
  );
}

/**
 * What the field is drawn as: one open box holding the digits for a sum, a
 * price or a count (a count's with × before it, how many tickets), or a box
 * per digit for a time or a date, `next` outlined. Empty, the ready
 * screen's blank ticket.
 */
export function Cells({
  kind,
  shown,
  next,
  state = "typing",
}: {
  kind: NumberKind;
  shown: string;
  /** Which box the next digit goes in, or null between rounds. */
  next: number | null;
  state?: BoxState;
}) {
  const t = useTranslations();
  const cell = [
    styles.cell,
    state === "right" && styles.right,
    (state === "wrong" || state === "struck") && styles.wrong,
  ];
  const digit = [
    styles.digit,
    state !== "typing" && state !== "right" && styles.wrongDigit,
  ];

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={styles.cells}
    >
      {isOpenBox(kind) ? (
        <>
          {kind === "count" && (
            <Text style={styles.times}>{t("numbers.times")}</Text>
          )}
          <View style={[cell, styles.open, next !== null && styles.next]}>
            <Text style={digit}>{shown}</Text>
          </View>
        </>
      ) : (
        Array.from({ length: NUMBER_DIGITS }, (_, i) => (
          // Index keys: the boxes are fixed while shown.
          <View key={i} style={styles.pair}>
            <View style={[cell, i === next && styles.next]}>
              <Text style={digit}>{shown.charAt(i)}</Text>
            </View>
            {i === PAIR - 1 && (
              <Text style={styles.separator}>{NUMBER_SEPARATOR[kind]}</Text>
            )}
          </View>
        ))
      )}
      {state === "struck" && <View style={styles.strike} />}
    </View>
  );
}

const styles = StyleSheet.create({
  // Over the boxes, unseen: the boxes are its display.
  input: { ...StyleSheet.absoluteFill, opacity: 0, color: "transparent" },
  done: {
    position: "absolute",
    top: "100%",
    right: 0,
    marginTop: 14,
    paddingHorizontal: 12,
    paddingVertical: 4,
    backgroundColor: colors.board,
    borderWidth: BORDER,
    borderColor: colors.ink,
    boxShadow: pixelShadow(3, colors.ink),
  },
  donePressed: { backgroundColor: colors.accentPale },
  doneText: {
    fontFamily: fonts.pixelBold,
    fontSize: 15,
    letterSpacing: 2,
    color: colors.ink,
  },
  cells: { flexDirection: "row", alignItems: "center", gap: 6 },
  pair: { flexDirection: "row", alignItems: "center", gap: 6 },
  cell: {
    alignItems: "center",
    justifyContent: "center",
    width: 46,
    height: 56,
    backgroundColor: colors.board,
    borderWidth: BORDER,
    borderColor: colors.ink,
    boxShadow: pixelShadow(4, colors.ink),
  },
  // A sum's, a price's or a count's one box: the same width whatever the answer.
  open: { width: 152, alignItems: "flex-end", paddingRight: 11 },
  next: { borderColor: colors.accent },
  right: { backgroundColor: colors.player },
  wrong: {
    backgroundColor: colors.wrongPale,
    borderColor: colors.rivalInk,
    boxShadow: pixelShadow(4, colors.rivalInk),
  },
  digit: {
    fontFamily: fonts.pixelBold,
    fontSize: 34,
    letterSpacing: 2,
    color: colors.ink,
  },
  wrongDigit: { color: colors.rivalInk },
  separator: {
    fontFamily: fonts.pixelBold,
    fontSize: 29,
    color: colors.ink,
  },
  times: {
    marginRight: 3,
    fontFamily: fonts.pixelBold,
    fontSize: 24,
    color: colors.ink,
  },
  // A wrong answer's boxes struck with one dark bar (round 68).
  strike: {
    position: "absolute",
    top: "50%",
    right: -6,
    left: -6,
    height: 4,
    marginTop: -2,
    backgroundColor: colors.ink,
  },
});
