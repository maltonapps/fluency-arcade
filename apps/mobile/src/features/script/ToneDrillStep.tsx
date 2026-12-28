import {
  pickResult,
  type ScriptLessonState,
} from "@fluency-arcade/core/features/script/scriptLesson";
import type { ScriptTone } from "@fluency-arcade/core/packs/types";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { ListenIcon } from "@/game/minigames/listening/ListenIcon";
import { BORDER, colors, fonts, pixelShadow } from "@/theme/theme";

import { lessonStyles } from "./lessonStyles";
import { PitchLine } from "./PitchLine";
import { RoundSquares } from "./RoundSquares";

/** The speaker's size (round 71's Chinese boards). */
const SPEAKER = 96;

/**
 * The tone drill (the web's `ToneDrillStep`, board zh-A-tonedrill at phone
 * size): its rounds as squares over a big gold speaker that plays the
 * round's syllable again, and the tones' pitch lines to pick from, two by
 * two, each with its tone's number. Once picked, a right pick shows teal, a
 * wrong one red with the right one teal, and the rest faded.
 */
export function ToneDrillStep({
  state,
  tones,
  onSay,
  onAnswer,
}: {
  state: Extract<ScriptLessonState, { step: "toneDrill" }>;
  tones: readonly ScriptTone[];
  onSay: (text: string) => void;
  onAnswer: (tone: string) => void;
}) {
  const t = useTranslations();
  const syllable = state.rounds.at(state.round);
  const result = pickResult(state);

  if (!syllable) {
    return null;
  }

  /** How a tone shows once the round is picked: the right one, the wrong pick, or faded. */
  const markOf = (option: string) => {
    if (result == null) {
      return null;
    }

    if (option === String(syllable.tone)) {
      return "right";
    }

    return option === state.picks.at(state.round) ? "wrong" : "dim";
  };

  return (
    <>
      <View style={lessonStyles.panel}>
        <RoundSquares state={state} />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t("script.hearSyllable")}
          onPress={() => onSay(syllable.say)}
          style={({ pressed }) => [styles.listen, pressed && styles.pressed]}
        >
          <ListenIcon saying px={SPEAKER / 2 / 16} color={colors.ink} />
        </Pressable>
      </View>
      <View accessibilityLabel={t("script.tonesLabel")} style={styles.picks}>
        {tones.map((tone, i) => {
          const option = String(i + 1);
          const mark = markOf(option);

          return (
            <Pressable
              key={`${String(state.round)}:${tone.syllable}`}
              accessibilityRole="button"
              accessibilityLabel={t("script.tonePick", { n: i + 1 })}
              aria-disabled={result != null}
              disabled={result != null}
              onPress={() => onAnswer(option)}
              style={({ pressed }) => [
                styles.pick,
                mark && styles[mark],
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.number}>{option}</Text>
              <PitchLine
                tone={i + 1}
                pitch={tone.pitch}
                width="60%"
                height={24}
              />
            </Pressable>
          );
        })}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  listen: {
    alignItems: "center",
    justifyContent: "center",
    width: SPEAKER,
    height: SPEAKER,
    backgroundColor: colors.accent,
    borderWidth: BORDER,
    borderColor: colors.ink,
    boxShadow: pixelShadow(6),
  },
  // Two by two, as the web's on a phone.
  picks: {
    alignSelf: "stretch",
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
    marginRight: 8,
  },
  pick: {
    flexGrow: 1,
    flexBasis: "40%",
    alignItems: "center",
    justifyContent: "center",
    minHeight: 64,
    backgroundColor: colors.white,
    borderWidth: BORDER,
    borderColor: colors.ink,
    boxShadow: pixelShadow(4, colors.ink),
  },
  right: { backgroundColor: colors.playerPale, borderColor: colors.playerInk },
  wrong: { backgroundColor: colors.wrongPale, borderColor: colors.wrongInk },
  dim: { opacity: 0.45 },
  pressed: { transform: [{ translateX: 2 }, { translateY: 2 }] },
  // The tone's number in the corner, as the web's key number.
  number: {
    position: "absolute",
    top: 2,
    left: 5,
    fontFamily: fonts.pixel,
    fontSize: 11,
    color: colors.muted,
  },
});
