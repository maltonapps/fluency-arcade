import type { DuelState } from "@fluency-arcade/core/game/duel";
import { numberKindOf } from "@fluency-arcade/core/game/minigames/numbers/numberPrompts";
import type { LangText as LangTextValue } from "@fluency-arcade/core/game/types";
import type { ReactNode } from "react";
import {
  Pressable,
  type StyleProp,
  StyleSheet,
  Text,
  type TextStyle,
  View,
  type ViewStyle,
} from "react-native";
import { useTranslations } from "use-intl";

import { LangText } from "@/components/LangText";
import { PixelArt } from "@/components/ui/PixelArt";
import { BORDER, colors, fonts, pixelShadow } from "@/theme/theme";

import { ListenIcon } from "../listening/ListenIcon";
import type { useSpokenWord } from "../listening/useSpokenWord";
import { bubbleMaxWidth } from "./sceneLayout";

/** REPLAY's tail, down to the traveller: its ink edge, and the bubble's fill inside. */
const TAIL = {
  px: 4,
  ink: ["10001", "10110", "11000"],
  fill: ["01110", "01000", "00000"],
} as const;

/** The tail turned to point right, from a bubble beside the traveller (#1173). */
const SIDE_TAIL = {
  px: 4,
  ink: ["100", "010", "010", "001", "111"],
  fill: ["000", "100", "100", "110", "000"],
} as const;

/** The largest a written round's words are drawn, shrinking with a narrow bubble so the longest still fits (#880). */
const WORDS_SIZE = 18;

/**
 * Folded beside the traveller (#1173): the words' size and lines (the
 * longest, Polish's sums, shrink to about 0.8 to fit them).
 */
const FOLDED_WORDS = { size: 15, lines: 3 } as const;

/**
 * What the traveller's speech bubble holds for one round: the words written
 * out over SLOWER and REPLAY for a pack with number spelling (#878), at
 * least two lines high so REPLAY and the patience never move; with no voice
 * for the language, the words in REPLAY's place and no SLOWER; then the
 * patience. Once the round is over, only what they said, edged green when
 * served or red when not. `folded` (the keyboard up on a short phone):
 * REPLAY and SLOWER are beside the ticket, so it holds only the words
 * (`FoldedWords`) and the patience.
 */
export function SpeechBubble({
  state,
  spoken,
  folded,
  sceneWidth,
  patience,
}: {
  state: DuelState;
  spoken: ReturnType<typeof useSpokenWord>;
  folded: boolean;
  sceneWidth: number;
  patience: ReactNode;
}) {
  const { round, phase, outcome } = state;
  const { prompt } = round;
  const live = phase === "playing";
  const { voiceless } = spoken;
  const wordsSize = Math.min(WORDS_SIZE, bubbleMaxWidth(sceneWidth, true) / 8);
  const said = outcome && !live;
  const edge =
    said && (outcome.reason === "correct" ? styles.hit : styles.miss);

  if (folded) {
    return said ? (
      <FoldedWords prompt={prompt} edge={edge} />
    ) : (
      <>
        {(round.written || voiceless) && <FoldedWords prompt={prompt} />}
        {patience}
      </>
    );
  }

  if (said) {
    return (
      <View style={[styles.say, edge]}>
        <LangText t={prompt} style={[styles.words, { fontSize: wordsSize }]} />
      </View>
    );
  }

  return (
    <>
      {round.written && (
        <View style={[styles.say, styles.written]}>
          <LangText
            t={prompt}
            style={[styles.words, { fontSize: wordsSize }]}
          />
        </View>
      )}
      {/* With no voice, written words need no REPLAY standing in for them. */}
      {!(voiceless && round.written) && (
        <Sayings
          state={state}
          spoken={spoken}
          words={[styles.words, { fontSize: wordsSize }]}
        />
      )}
      {patience}
    </>
  );
}

/**
 * The words in a bubble beside the traveller (#1173): across its fixed
 * width, smaller, on up to three lines, shrinking to fit them (measured
 * where they are drawn, as the box has a width), with the tail pointing
 * right at the traveller. `edge` colours it once the round is over.
 */
function FoldedWords({
  prompt,
  edge,
}: {
  prompt: LangTextValue;
  edge?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[styles.say, styles.foldedSay, edge]}>
      <LangText
        t={prompt}
        numberOfLines={FOLDED_WORDS.lines}
        adjustsFontSizeToFit
        style={[styles.words, { fontSize: FOLDED_WORDS.size }]}
      />
      <Tail side />
    </View>
  );
}

/** REPLAY with SLOWER over it while the round is live, or with no voice for the language, the words in REPLAY's place and no SLOWER. */
function Sayings({
  state,
  spoken,
  words,
}: {
  state: DuelState;
  spoken: ReturnType<typeof useSpokenWord>;
  words: StyleProp<TextStyle>;
}) {
  const t = useTranslations();
  const { round, phase } = state;
  const { speaking, say, saySlower, voiceless } = spoken;
  const canSay = phase === "playing" && !voiceless;
  const kind = numberKindOf(round);

  return (
    <View style={styles.sayings}>
      {!voiceless && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t("listening.slowerAria")}
          aria-disabled={!canSay}
          disabled={!canSay}
          onPress={saySlower}
          style={({ pressed }) => [styles.say, pressed && styles.pressed]}
        >
          <Text style={styles.label}>{t("listening.slower")}</Text>
        </Pressable>
      )}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={
          voiceless ? undefined : t(`numbers.replayAria.${kind}`)
        }
        aria-disabled={!canSay}
        disabled={!canSay}
        onPress={say}
        style={({ pressed }) => [styles.say, pressed && styles.pressed]}
      >
        {voiceless ? (
          <LangText t={round.prompt} style={words} />
        ) : (
          <>
            <ListenIcon saying={speaking} px={1.5} color={colors.ink} />
            <Text style={styles.label}>{t("listening.replay")}</Text>
          </>
        )}
        <Tail />
      </Pressable>
    </View>
  );
}

/** The bubble's tail under REPLAY, down to the traveller, or (`side`) out of its right edge, to the traveller beside it. */
function Tail({ side = false }: { side?: boolean }) {
  const { px, ink, fill } = side ? SIDE_TAIL : TAIL;

  return (
    <View style={side ? styles.sideTail : styles.tail}>
      <PixelArt rows={ink} px={px} color={colors.ink} />
      <View style={StyleSheet.absoluteFill}>
        <PixelArt rows={fill} px={px} color={colors.board} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  say: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 8,
    backgroundColor: colors.board,
    borderWidth: BORDER,
    borderColor: colors.ink,
    boxShadow: pixelShadow(4, colors.night),
  },
  // Folded, beside the traveller: tighter, so the longest words' three lines fit a short scene.
  foldedSay: {
    alignSelf: "stretch",
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  pressed: { backgroundColor: colors.accentPale },
  // SLOWER over REPLAY: the platform is cropped at the right.
  sayings: { alignItems: "flex-start", gap: 8 },
  label: {
    fontFamily: fonts.pixelBold,
    fontSize: 15,
    letterSpacing: 1,
    color: colors.ink,
  },
  words: { flexShrink: 1, color: colors.ink },
  // Over SLOWER, at least two lines high.
  written: {
    alignSelf: "stretch",
    minHeight: 2 * 21 + 8 + 2 * BORDER,
    paddingVertical: 4,
  },
  hit: { borderColor: colors.playerInk },
  miss: { borderColor: colors.rivalInk },
  tail: { position: "absolute", bottom: -16, left: 14 },
  sideTail: { position: "absolute", top: 4, right: -16 },
});
