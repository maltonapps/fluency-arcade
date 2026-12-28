import {
  boardWords,
  NO_EDGES,
} from "@fluency-arcade/core/game/minigames/sentence-building/sentenceBuildingRounds";
import type { Outcome, Round } from "@fluency-arcade/core/game/types";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { ComebackSparks } from "@/features/duel/ComebackSparks";
import { langProps } from "@/lib/langProps";
import { useReduceMotion } from "@/lib/useReduceMotion";
import { colors, fonts } from "@/theme/theme";

/**
 * The sentence as built so far, in a box of fixed height; a word taps back
 * out. The sentence's opening and final punctuation sit fixed around the
 * words (the final one greyed until every word is placed), and the word
 * placed first shows a capital, as core's `builtSentence` checks it. The
 * cursor and the final punctuation share the last word's slot, so they
 * wrap with it, never alone.
 * Sparks burst off it on a comeback, as off a prompt.
 */
export function BuiltSentence({
  round,
  placed,
  outcome,
  live,
  onTakeBack,
}: {
  round: Round;
  placed: readonly number[];
  /** Set once the round has resolved: the words show right if the player won it, wrong otherwise. */
  outcome: Outcome | null;
  /** Whether a placed word can be taken back: false once the round has resolved. */
  live: boolean;
  onTakeBack: (tile: number) => void;
}) {
  const t = useTranslations();
  const reduceMotion = useReduceMotion();
  const edges = round.edges ?? NO_EDGES;
  // The board's gap stands in for French's space before "?" and after "«"; a Text would show it twice.
  const [start, end] = [edges.start.trim(), edges.end.trim()];
  const complete = placed.length === (round.options?.length ?? 0);
  const { code, dir } = round.answerLang;
  const mark = outcome
    ? outcome.loser === "rival"
      ? styles.right
      : styles.wrong
    : null;

  const joined = round.joined && styles.joined;
  const tail = (
    <>
      {!outcome && !complete && <View style={styles.cursor} />}
      {end !== "" && (
        <Text style={[styles.text, mark, !complete && styles.waiting]}>
          {end}
        </Text>
      )}
    </>
  );

  return (
    <View
      accessibilityLabel={t("sentence.answerRow")}
      style={[styles.built, { direction: dir }, joined]}
    >
      {start !== "" && <Text style={[styles.text, mark]}>{start}</Text>}
      {boardWords(round, placed).map((word, k) => (
        <View key={placed[k]} style={[styles.slot, joined]}>
          <Pressable
            accessibilityRole="button"
            {...langProps(code)}
            aria-disabled={!live}
            disabled={!live}
            onPress={() => onTakeBack(placed[k])}
            style={[styles.word, mark && styles.settled]}
          >
            <Text style={[styles.text, mark]}>{word}</Text>
          </Pressable>
          {k === placed.length - 1 && tail}
        </View>
      ))}
      {placed.length === 0 && tail}
      {outcome?.comeback && !reduceMotion && (
        <ComebackSparks em={styles.text.fontSize} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  // A fixed height, so the board doesn't move as words are placed.
  built: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    alignContent: "center",
    justifyContent: "center",
    alignSelf: "stretch",
    columnGap: 8,
    rowGap: 4,
    height: 132,
    overflow: "hidden",
  },
  // A sentence written without spaces: its tiles touch.
  joined: { columnGap: 0 },
  // A placed word, and what follows the last one.
  slot: {
    flexDirection: "row",
    alignItems: "center",
    columnGap: 8,
    maxWidth: "100%",
  },
  word: {
    flexShrink: 1,
    minHeight: 40,
    justifyContent: "center",
    borderBottomWidth: 4,
    borderStyle: "dotted",
    borderColor: colors.line,
  },
  settled: { borderColor: "transparent" },
  text: {
    fontFamily: fonts.words,
    fontSize: 26,
    lineHeight: 34,
    color: colors.ink,
  },
  right: { color: colors.playerInk },
  wrong: { color: colors.rivalInk },
  waiting: { color: colors.line },
  cursor: { width: 4, height: 28, backgroundColor: colors.accent },
});
