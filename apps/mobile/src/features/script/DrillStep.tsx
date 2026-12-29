import {
  answerOf,
  type ScriptLessonState,
} from "@fluency-arcade/core/features/script/scriptLesson";
import type {
  LanguageInfo,
  ScriptLetter,
} from "@fluency-arcade/core/packs/types";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { LangText } from "@/components/LangText";
import { useLevelWide } from "@/features/level-check/levelStyles";
import { groupProps } from "@/lib/ariaProps";
import { BORDER, colors, fonts, pixelShadow } from "@/theme/theme";

import { DrillPick } from "./DrillPick";
import { LessonPanel } from "./LessonParts";
import { wideBox } from "./lessonStyles";
import { RoundSquares } from "./RoundSquares";
import { SpeakerMark } from "./SpeakerMark";
import { usePickFocus } from "./usePickFocus";

export type DrillState = Extract<ScriptLessonState, { step: "drill" }>;

/** The drilled letter's width (round 71's slider, not scaled). */
const BIG = 128;

/** The four answers' row at its widest on a desktop. */
export const WIDE_PICKS = 640;

/**
 * A group's drill (the web's `DrillStep`): its rounds as squares, the
 * letter big (said on tap), and four answers two by two, picked by a tap:
 * sounds, or meanings for characters (#1045), whose pinyin then shows under
 * the character once picked. Once picked, a right pick shows teal; a wrong
 * one red, with the right one teal, and the rest faded. On a desktop the
 * four are on a row, each with its number key.
 */
export function DrillStep({
  state,
  language,
  canSay,
  onSay,
  onAnswer,
}: {
  state: DrillState;
  language: LanguageInfo;
  canSay: boolean;
  onSay: (text: string) => void;
  onAnswer: (answer: string) => void;
}) {
  const t = useTranslations();
  const round = state.rounds.at(state.round);
  const pick = state.picks.at(state.round);
  const wide = useLevelWide();
  const { row, first, tabIndex } = usePickFocus(pick == null);

  if (!round) {
    return null;
  }

  const characters = round.letter.meaning != null;
  /** How an answer shows once the round is picked: the right one, the wrong pick, or faded. */
  const markOf = (option: string) => {
    if (pick == null) {
      return null;
    }

    if (option === answerOf(round.letter)) {
      return "right";
    }

    return option === pick ? "wrong" : "dim";
  };

  return (
    <>
      <LessonPanel>
        <RoundSquares state={state} />
        <BigLetter
          letter={round.letter}
          picked={pick != null}
          language={language}
          canSay={canSay}
          onSay={onSay}
        />
      </LessonPanel>
      <View
        ref={row}
        tabIndex={tabIndex}
        {...groupProps(t(characters ? "script.meanings" : "script.sounds"))}
        style={[styles.picks, wide && wideBox(wide, WIDE_PICKS)]}
      >
        {round.options.map((option, i) => {
          const mark = markOf(option);

          return (
            <DrillPick
              key={`${String(state.round)}:${option}`}
              ref={i === 0 ? first : undefined}
              mark={mark}
              keyNumber={i + 1}
              style={wide && styles.widePick}
              onPress={() => onAnswer(option)}
            >
              <Text
                style={[
                  styles.pickText,
                  characters && styles.meaning,
                  mark === "wrong" && styles.wrongText,
                ]}
              >
                {option}
              </Text>
            </DrillPick>
          );
        })}
      </View>
    </>
  );
}

/** The drilled letter, big, said on tap where it can be heard; a character's pinyin shows under it once picked (its line kept from the start, so nothing moves). */
function BigLetter({
  letter,
  picked,
  language,
  canSay,
  onSay,
}: {
  letter: ScriptLetter;
  picked: boolean;
  language: LanguageInfo;
  canSay: boolean;
  onSay: (text: string) => void;
}) {
  const t = useTranslations();
  const wide = useLevelWide();
  // One size on every desktop: the step doesn't multiply it.
  const size = BIG / (wide?.s ?? 1);
  const shown = (
    <>
      <LangText
        t={{ text: letter.letter, lang: language.code, dir: language.dir }}
        style={[
          styles.bigLetter,
          { fontSize: size * 0.8 },
          // The website's tile is no taller than its letter.
          wide && { lineHeight: size * 0.8 },
        ]}
      />
      {letter.meaning != null && (
        <LangText
          t={{ text: letter.sound, lang: language.code, dir: language.dir }}
          style={[styles.reveal, !picked && styles.unseen]}
        />
      )}
    </>
  );

  return canSay ? (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t("script.sayLetter", { letter: letter.letter })}
      onPress={() => onSay(letter.say)}
      style={[styles.big, { width: size }]}
    >
      <SpeakerMark size={96} />
      {shown}
    </Pressable>
  ) : (
    <View style={[styles.big, { width: size }]}>{shown}</View>
  );
}

const styles = StyleSheet.create({
  big: {
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    paddingVertical: 12,
    backgroundColor: colors.board,
    borderWidth: BORDER,
    borderColor: colors.accent,
    boxShadow: pixelShadow(6, colors.accent),
  },
  bigLetter: { color: colors.ink },
  reveal: { fontSize: 22, color: colors.muted },
  unseen: { opacity: 0 },
  // Two by two, as the web's on a phone.
  picks: {
    alignSelf: "stretch",
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
    marginRight: 8,
  },
  widePick: { flexBasis: 0 },
  pickText: {
    fontFamily: fonts.pixelBold,
    fontSize: 20,
    letterSpacing: 1,
    color: colors.ink,
    textAlign: "center",
  },
  wrongText: { color: colors.wrongInk },
  // A character's meaning is a base-language word: the words font, as on MEET.
  meaning: { fontFamily: fonts.words, letterSpacing: 0 },
});
