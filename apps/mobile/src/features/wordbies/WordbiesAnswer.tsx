import type { WordbiesState } from "@fluency-arcade/core/features/wordbies/wordbies";
import { struckAnswer } from "@fluency-arcade/core/features/wordbies/wordbiesMatch";
import type { WordbiesMode } from "@fluency-arcade/core/features/wordbies/wordbiesMode";
import { knockedOut } from "@fluency-arcade/core/features/wordbies/wordbiesRecord";
import type { AnswerLang } from "@fluency-arcade/core/game/types";
import { StyleSheet, View } from "react-native";

import { Zoomed } from "@/components/Zoomed";
import { useBoardStyles } from "@/features/duel/boardStyles";
import { BORDER, colors } from "@/theme/theme";

import { WordbiesInput } from "./WordbiesInput";
import { PicksRoom, WordbiesPicks } from "./WordbiesPicks";

/**
 * The answer strip under the scene, by how the run is played (#1253):
 * EASY's four picks, or the input. On the ready screen the input sits over
 * the four, unseen, so the strip keeps one height at every difficulty; a
 * typed run gives that room back to the graveyard, where the open keyboard
 * leaves least, as the web's on a phone. A desktop's keeps it all run.
 */
export function WordbiesAnswer({
  mode,
  state,
  answerLang,
  read,
  onAnswer,
}: {
  mode: WordbiesMode;
  state: WordbiesState;
  answerLang: AnswerLang;
  /** Whether picks carry a reading (`choicesRead`), so blank ones keep its line. */
  read: boolean;
  onAnswer: (given: string) => void;
}) {
  const { phase } = state;
  const board = useBoardStyles();

  return (
    <Zoomed>
      <View style={[styles.strip, board?.strip]}>
        {mode.answerBy === "pick" ? (
          <WordbiesPicks
            state={state}
            answerLang={answerLang}
            read={read}
            onAnswer={onAnswer}
          />
        ) : (
          <WordbiesInput
            phase={phase}
            answerLang={answerLang}
            wrongKey={state.wrongKey}
            struck={struckAnswer(state)}
            room={
              (board || phase === "idle") && (
                <PicksRoom answerLang={answerLang} read={read} />
              )
            }
            // Every knockout, a +0 one included, and every wrong answer starts a new entry.
            answered={knockedOut(state).length + state.wrongKey}
            onAnswer={onAnswer}
          />
        )}
      </View>
    </Zoomed>
  );
}

const styles = StyleSheet.create({
  strip: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 12,
    backgroundColor: colors.strip,
    borderTopWidth: BORDER,
    borderColor: colors.ink,
  },
});
