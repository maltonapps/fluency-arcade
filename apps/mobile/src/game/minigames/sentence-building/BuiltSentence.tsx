import {
  boardWords,
  NO_EDGES,
} from "@fluency-arcade/core/game/minigames/sentence-building/sentenceBuildingRounds";
import type { Outcome, Round } from "@fluency-arcade/core/game/types";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { ComebackSparks } from "@/features/duel/ComebackSparks";
import { groupProps } from "@/lib/ariaProps";
import { langProps } from "@/lib/langProps";
import { useReduceMotion } from "@/lib/useReduceMotion";
import { useWide } from "@/lib/WideScreen";
import { colors, fonts } from "@/theme/theme";

import {
  builtFont,
  CURSOR,
  JOINED_GAP,
  sentenceSizes,
  WORD_LINE,
  WORD_PAD,
} from "./sentenceType";

/**
 * The sentence as built so far, in a box of fixed height; a word taps back
 * out. The sentence's opening and final punctuation sit fixed around the
 * words (the final one greyed until every word is placed), and the word
 * placed first shows a capital, as core's `builtSentence` checks it. The
 * cursor and the final punctuation share the last word's slot, so they
 * wrap with it, never alone.
 * On a desktop the words shrink as they fill the box, as the website's.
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

  const words = boardWords(round, placed);
  const look = useWideLook(round, words);
  const joined = round.joined && (look?.joined ?? styles.joined);
  const tail = (
    <>
      {!outcome && !complete && <View style={[styles.cursor, look?.cursor]} />}
      {end !== "" && (
        <Text
          style={[
            styles.text,
            look?.text,
            mark,
            !complete && styles.waiting,
            look?.final,
          ]}
        >
          {end}
        </Text>
      )}
    </>
  );

  return (
    <View
      {...groupProps(t("sentence.answerRow"))}
      style={[styles.built, { direction: dir }, look?.built, joined]}
    >
      {start !== "" && (
        <Text style={[styles.text, look?.text, mark, look?.opening]}>
          {start}
        </Text>
      )}
      {words.map((word, k) => (
        <View key={placed[k]} style={[styles.slot, look?.slot, joined]}>
          <Pressable
            accessibilityRole="button"
            {...langProps(code)}
            aria-disabled={!live}
            disabled={!live}
            onPress={() => onTakeBack(placed[k])}
            style={[styles.word, look?.word, mark && styles.settled]}
          >
            <Text style={[styles.text, look?.text, mark]}>{word}</Text>
          </Pressable>
          {k === placed.length - 1 && tail}
        </View>
      ))}
      {placed.length === 0 && tail}
      {outcome?.comeback && !reduceMotion && (
        <ComebackSparks em={look?.text.fontSize ?? styles.text.fontSize} />
      )}
    </View>
  );
}

/** The website's desktop look at the size these `words` fit at; null on a phone's layout. */
function useWideLook(round: Round, words: readonly string[]) {
  const wide = useWide();

  if (!wide) {
    return null;
  }

  const { builtHeight, wordGap, rowGap } = sentenceSizes(wide);
  const font = builtFont(words, round, wide);
  // Its punctuation hugs the word beside it, across most of the gap.
  const hug = round.joined ? 0 : WORD_PAD + 2 - wordGap;

  return {
    built: { columnGap: wordGap, rowGap, height: builtHeight },
    joined: { columnGap: JOINED_GAP },
    slot: { columnGap: wordGap },
    word: { minHeight: 0, paddingHorizontal: round.joined ? 0 : WORD_PAD },
    text: { fontSize: font, lineHeight: font * WORD_LINE },
    cursor: { width: CURSOR * font, height: 1.05 * font },
    opening: { marginEnd: hug },
    final: { marginStart: hug },
  };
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
