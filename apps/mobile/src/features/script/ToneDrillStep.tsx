import {
  pickResult,
  type ScriptLessonState,
} from "@fluency-arcade/core/features/script/scriptLesson";
import type { ScriptTone } from "@fluency-arcade/core/packs/types";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { useLevelWide } from "@/features/level-check/levelStyles";
import { ListenIcon } from "@/game/minigames/listening/ListenIcon";
import { groupProps } from "@/lib/ariaProps";
import { useWide } from "@/lib/WideScreen";
import { BORDER, colors, fonts, pixelShadow } from "@/theme/theme";

import { DrillPick } from "./DrillPick";
import { WIDE_PICKS } from "./DrillStep";
import { LessonPanel } from "./LessonParts";
import { wideBox } from "./lessonStyles";
import { PitchLine } from "./PitchLine";
import { RoundSquares } from "./RoundSquares";
import { usePickFocus } from "./usePickFocus";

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
  const keyed = useWide() !== null;
  const wide = useLevelWide();
  const { row, first, tabIndex } = usePickFocus(result == null);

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
      <LessonPanel>
        <RoundSquares state={state} />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t("script.hearSyllable")}
          onPress={() => onSay(syllable.say)}
          style={({ pressed }) => [styles.listen, pressed && styles.pressed]}
        >
          <ListenIcon saying px={SPEAKER / 2 / 16} color={colors.ink} />
        </Pressable>
      </LessonPanel>
      <View
        ref={row}
        tabIndex={tabIndex}
        {...groupProps(t("script.tonesLabel"))}
        style={[styles.picks, wide && wideBox(wide, WIDE_PICKS)]}
      >
        {tones.map((tone, i) => {
          const option = String(i + 1);
          const mark = markOf(option);

          return (
            <DrillPick
              key={`${String(state.round)}:${tone.syllable}`}
              ref={i === 0 ? first : undefined}
              mark={mark}
              label={t("script.tonePick", { n: i + 1 })}
              keyNumber={i + 1}
              onPress={() => onAnswer(option)}
              style={[styles.pick, wide && styles.widePick]}
            >
              {!keyed && <Text style={styles.number}>{option}</Text>}
              <PitchLine
                tone={i + 1}
                pitch={tone.pitch}
                width="60%"
                height={24}
              />
            </DrillPick>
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
  pick: { paddingHorizontal: 0 },
  widePick: { flexBasis: 0 },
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
