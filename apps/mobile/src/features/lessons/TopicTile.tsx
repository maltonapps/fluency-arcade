import { WORD_LESSON } from "@fluency-arcade/core/config/game";
import {
  doneIn,
  lessonSquares,
} from "@fluency-arcade/core/features/lessons/lessonsDone";
import type { Topic } from "@fluency-arcade/core/packs/topics";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { colors, fonts } from "@/theme/theme";

import { TILE_BOX, TILE_TEXT_SCALE, tileStyles } from "./tileStyles";

/** A lesson square at its largest, the gap between two, and how many share a row. */
const SQUARE = 8;
const GAP = 2;
const ROW = WORD_LESSON.tileSquares / 2;

/**
 * One topic's tile on the topics screen (the web's `TopicTile`): its name, a
 * lesson square per lesson (done teal, the next one gold, the rest faint),
 * twelve to a row, and its lessons done of its lessons. Both rows' room is
 * kept on every tile, and stays empty while the pack's lessons are being
 * counted (`lessons` null). No press until its next lesson is known.
 */
export function TopicTile({
  topic,
  lessons,
  done,
  width,
  onPress,
}: {
  topic: Topic;
  /** How many lessons the topic has; null until known. */
  lessons: number | null;
  /** The topic's lessons done. */
  done: readonly number[] | undefined;
  width: number;
  onPress?: () => void;
}) {
  const t = useTranslations();
  const name = t(`topics.names.${topic}`);
  const count = { done: doneIn(done, lessons ?? 0), of: lessons ?? 0 };
  const squares = lessonSquares(done, lessons ?? 0);
  const size = Math.min(
    SQUARE,
    Math.floor((width - TILE_BOX - (ROW - 1) * GAP) / ROW),
  );

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={
        lessons == null
          ? name
          : t("lessons.tileAria", { topic: name, ...count })
      }
      disabled={onPress == null}
      onPress={onPress}
      style={({ pressed }) => [
        tileStyles.tile,
        { width },
        pressed && tileStyles.pressed,
      ]}
    >
      <Text
        maxFontSizeMultiplier={TILE_TEXT_SCALE}
        style={[tileStyles.name, styles.name]}
      >
        {name}
      </Text>
      <View style={[styles.squares, { height: 2 * size + GAP }]}>
        {[squares.slice(0, ROW), squares.slice(ROW)].map((row, y) => (
          // Index keys: a topic's lessons are fixed while the app runs.
          <View key={y} style={styles.row}>
            {row.map((square, x) => (
              <View
                key={x}
                style={[styles[square], { width: size, height: size }]}
              />
            ))}
          </View>
        ))}
      </View>
      <Text maxFontSizeMultiplier={TILE_TEXT_SCALE} style={styles.count}>
        {lessons == null ? " " : t("lessons.count", count)}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  // Two lines' room on every tile, and a taller row's spare height, so the squares stand level.
  name: { flexGrow: 1, minHeight: 32 },
  squares: { gap: GAP },
  row: { flexDirection: "row", gap: GAP },
  done: { backgroundColor: colors.player },
  next: { backgroundColor: colors.accent },
  todo: { backgroundColor: colors.squareFaint },
  count: {
    alignSelf: "flex-end",
    fontFamily: fonts.pixel,
    fontSize: 13,
    letterSpacing: 1,
    color: colors.player,
  },
});
