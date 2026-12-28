import type { RaceState } from "@fluency-arcade/core/game/minigames/typing-race/race";
import {
  type CharMark,
  type MarkedChar,
  wordMarks,
} from "@fluency-arcade/core/game/minigames/typing-race/raceWord";
import { StyleSheet, Text, type TextStyle, View } from "react-native";

import { useWide } from "@/lib/WideScreen";
import { colors, fonts } from "@/theme/theme";

/** A word's letters are set at this size, on a line this tall. */
interface TextSize {
  fontSize: number;
  lineHeight: number;
}

const MARK: Record<CharMark, TextStyle> = {
  right: { color: colors.ink },
  wrong: { color: colors.wrongInk, backgroundColor: colors.wrongPale },
  todo: { color: colors.muted },
  composing: { color: colors.ink, backgroundColor: colors.track },
  extra: { color: colors.wrongInk, backgroundColor: colors.wrongPale },
};

/**
 * The text's words: finished ones in ink, their wrong letters red on pink;
 * the current word on a pale yellow strip, with the caret after what is
 * typed; the rest muted. Each word stays whole on its line.
 */
export function RaceWords({
  state,
  size,
  onCurrentTop,
}: {
  state: RaceState;
  size: TextSize;
  /** Where the current word's line starts, so the board can keep it in view. */
  onCurrentTop: (top: number) => void;
}) {
  const { words, done, typed, composing } = state;
  const at = done.length;

  // Index keys: the text only grows at its end. The current word has a key of
  // its own, so it is laid out afresh and tells the board where its line is.
  return words.map((word, i) => {
    const finished = done.at(i);

    if (i === at) {
      return (
        <CurrentWord
          key={`current-${String(i)}`}
          marks={wordMarks(word.text, typed, composing)}
          caret={Array.from(typed.normalize("NFC")).length}
          size={size}
          onTop={onCurrentTop}
        />
      );
    }

    return (
      <View key={i} style={{ height: size.lineHeight }}>
        {finished && !finished.right ? (
          // A letter left untyped in a finished word is a mistake too.
          <Letters
            marks={wordMarks(word.text, finished.typed, "").map((c) =>
              c.mark === "todo" ? { ...c, mark: "wrong" } : c,
            )}
            size={size}
          />
        ) : (
          <Text style={[styles.text, size, finished ? MARK.right : MARK.todo]}>
            {word.text}
          </Text>
        )}
      </View>
    );
  });
}

/** Letters in a row, each coloured by its mark. */
function Letters({ marks, size }: { marks: MarkedChar[]; size: TextSize }) {
  return (
    <Text style={[styles.text, size]}>
      {/* Index keys: a word's letters keep their places. */}
      {marks.map((c, j) => (
        <Text key={j} style={MARK[c.mark]}>
          {c.ch}
        </Text>
      ))}
    </Text>
  );
}

/** The word being typed: what is typed, the caret, then what is left. */
function CurrentWord({
  marks,
  caret,
  size,
  onTop,
}: {
  marks: MarkedChar[];
  caret: number;
  size: TextSize;
  onTop: (top: number) => void;
}) {
  // The website's desktop strip is closer round the word, on a gold line.
  const wide = useWide();

  return (
    <View
      onLayout={(e) => onTop(e.nativeEvent.layout.y)}
      style={[
        styles.current,
        { height: size.lineHeight },
        wide && {
          height: 1.2 * size.fontSize,
          marginVertical: (size.lineHeight - 1.2 * size.fontSize) / 2,
          boxShadow: `0 4px 0 ${colors.accent}`,
        },
      ]}
    >
      <Letters marks={marks.slice(0, caret)} size={size} />
      <View style={[styles.caret, { height: size.fontSize }]} />
      <Letters marks={marks.slice(caret)} size={size} />
    </View>
  );
}

const styles = StyleSheet.create({
  text: { fontFamily: fonts.words, color: colors.ink },
  current: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.accentPale,
  },
  caret: { width: 3, backgroundColor: colors.ink },
});
