import {
  type TileSide,
  type TileState,
  tileState,
} from "@fluency-arcade/core/game/matchBoard";
import {
  type PickedTile,
  pickTile,
  tileId,
} from "@fluency-arcade/core/game/minigames/shared/pickTile";
import type {
  LangText as LangTextValue,
  MatchBoard,
} from "@fluency-arcade/core/game/types";
import { useState } from "react";
import {
  Animated,
  Pressable,
  StyleSheet,
  View,
  type ViewStyle,
} from "react-native";
import { useTranslations } from "use-intl";

import { LangText } from "@/components/LangText";
import { FeedbackBand } from "@/features/duel/FeedbackBand";
import { FuseBar } from "@/features/duel/FuseBar";
import type { PlayAreaProps } from "@/game/controlsProps";
import { letterEms } from "@/lib/ems";
import { LEAST_FONT } from "@/lib/fitStep";
import { pickFont } from "@/lib/pickFont";
import { keyframes } from "@/lib/pixelSteps";
import { useNarrow } from "@/lib/useNarrow";
import { useReduceMotion } from "@/lib/useReduceMotion";
import { useSpriteClock } from "@/lib/useSpriteClock";
import { BORDER, colors, pixelShadow } from "@/theme/theme";

/** Tiles to a row: a full board is four rows of three. */
const COLUMNS = 3;

/** The gap between tiles, and the room at the board's sides. */
const GAP = 10;
const SIDES = 12;

/** A tile's padding, and the height its words have on the shortest screen. */
const PAD = 6;
const WORDS_HEIGHT = 84;

/** A tile's type at its largest, and a reading's line under it. */
const TEXT = 20;
const READING_LINE = 22;

/** The type size of a tile's words in a browser `narrow` wide, which can't shrink them itself: every one whole, wrapping between words. */
const narrowFont = ({ text, reading }: LangTextValue, narrow: number) =>
  pickFont(
    [text],
    {
      width:
        (narrow - 2 * SIDES - (COLUMNS - 1) * GAP) / COLUMNS -
        2 * (PAD + BORDER),
      height: WORDS_HEIGHT - (reading ? READING_LINE : 0),
      fontScale: 1,
      most: TEXT,
      least: LEAST_FONT,
    },
    letterEms,
  );

/**
 * Matching pairs' board: one fuse over the tiles, paired by two taps in either
 * order. A pair's result shows on its tiles; the band only when the board ends.
 */
export function MatchPlayArea({
  state,
  pack,
  fuseLit,
  onSubmit,
}: PlayAreaProps) {
  const t = useTranslations();
  const { round, phase, outcome, animating } = state;
  const still = useReduceMotion();
  const board = round.board;
  // The tile picked first, kept while its board is on: a new board has new tiles.
  const [picked, setPicked] = useState<
    (PickedTile & { tiles: MatchBoard["tiles"] }) | null
  >(null);

  if (!board) {
    return null;
  }

  const selected = picked?.tiles === board.tiles ? picked : null;
  const selectedId = selected && tileId(selected.itemId, selected.side);
  const pairOf = (itemId: string) =>
    board.pairs.find((p) => p.itemId === itemId);
  const stateOf = (itemId: string, side: TileSide) =>
    tileState(board, animating, outcome?.reason === "timeout", itemId, side);

  const pick = (itemId: string, side: TileSide) => {
    const result = pickTile(selected, itemId, side);

    if (result.kind === "pick") {
      setPicked(result.picked && { ...result.picked, tiles: board.tiles });

      return;
    }

    const meaning = pairOf(result.meaningItem)?.meaning;

    setPicked(null);

    if (meaning) {
      onSubmit(meaning.text, result.wordItem);
    }
  };

  const rows = Array.from(
    { length: Math.ceil(board.tiles.length / COLUMNS) },
    (_, row) => board.tiles.slice(row * COLUMNS, (row + 1) * COLUMNS),
  );

  return (
    <View style={styles.area}>
      <FuseBar lit={fuseLit} />
      <View accessibilityLabel={t("matchBoardLabel")} style={styles.grid}>
        {/* Index keys: a board's rows are fixed while it is shown. */}
        {rows.map((tiles, row) => (
          <View key={row} style={styles.row}>
            {tiles.map(({ itemId, side }) => {
              const tile = stateOf(itemId, side);
              const text = pairOf(itemId)?.[side];
              const id = tileId(itemId, side);

              return tile === "gone" || !text ? (
                <View key={id} style={[styles.tile, styles.gone]} />
              ) : (
                <MatchTile
                  key={id}
                  text={text}
                  state={tile}
                  selected={selectedId === id}
                  pickable={phase === "playing" && tile === "free"}
                  still={still}
                  onPick={() => pick(itemId, side)}
                />
              );
            })}
          </View>
        ))}
      </View>
      <FeedbackBand state={state} pack={pack} />
    </View>
  );
}

const MARK: Partial<Record<TileState, ViewStyle>> = {
  right: { backgroundColor: colors.player },
  wrong: { backgroundColor: colors.rival },
  // The fuse ran out: what is left of the board goes grey.
  dead: {
    backgroundColor: colors.strip,
    borderColor: colors.line,
    boxShadow: undefined,
  },
};

/** The web's `matchPop`: 240 ms, from 1.12 times the size to its own in 3 steps. */
const POP = { ms: 240, ...keyframes([0, 1], 3) };
const POP_SCALE = [1.12, 1];
/** The web's `matchShake` played twice: 280 ms each, out to the left at 25% and the right at 75%, in 4 steps. */
const SHAKE = {
  ms: 560,
  ...keyframes([0, 0.125, 0.375, 0.5, 0.625, 0.875, 1], 4),
};
const SHAKE_X = [0, -6, 6, 0, -6, 6, 0];

/**
 * One tile on the board: a pair's word or its meaning. Every tile is the
 * same white; the player tells them apart. A right pair's tiles pop and a
 * wrong one's shake, unless `still` (Reduce Motion).
 */
function MatchTile({
  text,
  state,
  selected,
  pickable,
  still,
  onPick,
}: {
  text: LangTextValue;
  state: TileState;
  selected: boolean;
  pickable: boolean;
  still: boolean;
  onPick: () => void;
}) {
  const right = state === "right";
  const marked = !still && (right || state === "wrong");
  const motion = right ? POP : SHAKE;
  const clock = useSpriteClock({
    ms: motion.ms,
    easing: motion.easing,
    still: !marked,
    once: true,
    replay: state,
    rest: "end",
  });
  const value = clock.interpolate({
    inputRange: motion.inputRange,
    outputRange: right ? POP_SCALE : SHAKE_X,
  });
  const moving = {
    transform: [right ? { scale: value } : { translateX: value }],
  };
  const narrow = useNarrow();
  const font = narrow && narrowFont(text, narrow);
  // One line for a lone word, so a long one shrinks to fit rather than breaking in two.
  const lines = (text.text.includes(" ") ? 2 : 1) + (text.reading ? 1 : 0);

  return (
    <Animated.View style={[styles.tileSlot, moving]}>
      <Pressable
        accessibilityRole="button"
        aria-selected={selected}
        aria-disabled={!pickable}
        disabled={!pickable}
        onPress={onPick}
        style={[styles.tile, selected && styles.selected, MARK[state]]}
      >
        <LangText
          t={text}
          numberOfLines={font === null ? lines : undefined}
          adjustsFontSizeToFit
          minimumFontScale={0.6}
          style={[
            styles.text,
            font !== null && [
              styles.webText,
              { fontSize: font, lineHeight: font * 1.2 },
            ],
            state === "dead" && styles.deadText,
          ]}
        />
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  area: {
    flex: 1,
    alignItems: "center",
    gap: GAP,
    paddingHorizontal: SIDES,
    paddingBottom: 12,
    overflow: "hidden",
  },
  grid: { flex: 1, alignSelf: "stretch", gap: GAP },
  row: { flex: 1, flexDirection: "row", gap: GAP },
  tileSlot: { flex: 1 },
  tile: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 44,
    paddingHorizontal: PAD,
    backgroundColor: colors.board,
    borderWidth: BORDER,
    borderColor: colors.ink,
    boxShadow: pixelShadow(4, colors.ink),
  },
  selected: {
    backgroundColor: colors.accent,
    boxShadow: pixelShadow(6, colors.ink),
    transform: [{ translateX: -2 }, { translateY: -2 }],
  },
  // A pair that has left the board keeps its tiles' room.
  gone: {
    backgroundColor: "transparent",
    borderColor: colors.strip,
    boxShadow: undefined,
  },
  text: {
    fontSize: TEXT,
    lineHeight: 24,
    color: colors.ink,
    textAlign: "center",
  },
  // No wider than its tile, so a word too long for it breaks.
  webText: { maxWidth: "100%" },
  deadText: { color: colors.muted },
});
