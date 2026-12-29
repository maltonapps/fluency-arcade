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
import { type ComponentRef, useRef, useState } from "react";
import {
  Animated,
  Pressable,
  StyleSheet,
  View,
  type ViewStyle,
} from "react-native";
import { useTranslations } from "use-intl";

import { LangText } from "@/components/LangText";
import { EDGE_FUSE } from "@/features/duel/boardStyles";
import { FeedbackBand } from "@/features/duel/FeedbackBand";
import { FuseBar } from "@/features/duel/FuseBar";
import type { PlayAreaProps } from "@/game/controlsProps";
import { groupProps, pressedProps } from "@/lib/ariaProps";
import { keyframes } from "@/lib/pixelSteps";
import { useArrowFocus } from "@/lib/useArrowFocus";
import { useKey } from "@/lib/useKey";
import { useNarrow } from "@/lib/useNarrow";
import { useReduceMotion } from "@/lib/useReduceMotion";
import { useSpriteClock } from "@/lib/useSpriteClock";
import { useTileFocus } from "@/lib/useTileFocus";
import { useWide } from "@/lib/WideScreen";
import { BORDER, colors, pixelShadow, wideShadow } from "@/theme/theme";

import {
  COLUMNS,
  GAP,
  LINE,
  narrowTile,
  PAD,
  SIDES,
  TEXT,
  TILE_READING,
  tileFont,
  WIDE,
  wideColumns,
  wideTile,
} from "./tileType";

/**
 * Matching pairs' board: one fuse over the tiles, paired by two taps in either
 * order. A pair's result shows on its tiles; the band only when the board ends.
 * On a desktop it is the website's: the arrows move between the tiles, and
 * Escape lets go of the one picked.
 */
export function MatchPlayArea({
  state,
  pack,
  fuseLit,
  onSubmit,
}: PlayAreaProps) {
  const t = useTranslations();
  const { board } = state.round;
  const { grid, columns, selectedId, tileOf, pick } = useMatchTiles(
    state,
    onSubmit,
  );
  const wide = useWide();
  const still = useReduceMotion();

  if (!board) {
    return null;
  }

  const rows = Array.from(
    { length: Math.ceil(board.tiles.length / columns) },
    (_, row) => board.tiles.slice(row * columns, (row + 1) * columns),
  );

  return (
    <View style={[styles.area, wide && styles.wideArea]}>
      <FuseBar lit={fuseLit} style={wide && EDGE_FUSE} />
      <View
        ref={grid}
        {...groupProps(t("matchBoardLabel"))}
        style={[styles.grid, wide && styles.wideGrid]}
      >
        {/* Index keys: a board's rows are fixed while it is shown. */}
        {rows.map((tiles, row) => (
          <View key={row} style={[styles.row, wide && styles.wideRow]}>
            {tiles.map(({ itemId, side }) => {
              const { state: tile, text } = tileOf(itemId, side);
              const id = tileId(itemId, side);

              return tile === "gone" || !text ? (
                <View
                  key={id}
                  style={[styles.tile, styles.gone, wide && styles.wideGone]}
                />
              ) : (
                <MatchTile
                  key={id}
                  text={text}
                  state={tile}
                  selected={selectedId === id}
                  pickable={state.phase === "playing" && tile === "free"}
                  still={still}
                  onPick={() => pick(itemId, side)}
                />
              );
            })}
            {/* A practice board's short last row keeps its tiles the others' width on a desktop. */}
            {wide &&
              Array.from({ length: columns - tiles.length }, (_, i) => (
                <View key={i} style={styles.tileSlot} />
              ))}
          </View>
        ))}
      </View>
      <FeedbackBand state={state} pack={pack} under={wide !== null} />
    </View>
  );
}

/** The board's picking: the tile picked first, by a press or by key on a desktop, and what a second one makes of it. */
function useMatchTiles(
  state: PlayAreaProps["state"],
  onSubmit: PlayAreaProps["onSubmit"],
) {
  const { round, phase, outcome, animating } = state;
  const board = round.board;
  // The tile picked first, kept while its board is on: a new board has new tiles.
  const [picked, setPicked] = useState<
    (PickedTile & { tiles: MatchBoard["tiles"] }) | null
  >(null);
  const wide = useWide();
  const columns = wide ? wideColumns(wide) : COLUMNS;
  const grid = useRef<ComponentRef<typeof View>>(null);
  const live = phase === "playing";
  const selected = picked && picked.tiles === board?.tiles ? picked : null;

  useArrowFocus(grid);
  useTileFocus(grid, {
    live: live && wide !== null,
    tiles: board?.tiles,
    animating,
    columns,
  });
  // Before BACK's own Escape.
  useKey(
    "Escape",
    () => setPicked(null),
    live && wide !== null && selected !== null,
    true,
  );

  const pairOf = (itemId: string) =>
    board?.pairs.find((p) => p.itemId === itemId);
  /** How a tile stands, and its words; none once its pair is gone. */
  const tileOf = (itemId: string, side: TileSide) => ({
    state: board
      ? tileState(board, animating, outcome?.reason === "timeout", itemId, side)
      : "gone",
    text: pairOf(itemId)?.[side],
  });

  const pick = (itemId: string, side: TileSide) => {
    // A desktop's tile keeps the focus while it can't be picked.
    if (!board || !live || tileOf(itemId, side).state !== "free") {
      return;
    }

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

  return {
    grid,
    columns,
    selectedId: selected && tileId(selected.itemId, selected.side),
    tileOf,
    pick,
  };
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
  const wide = useWide();
  const room = wide ? wideTile(wide) : narrow && narrowTile(narrow);
  const font = room && tileFont(text, room);
  const line = wide ? WIDE.line : LINE;
  // A disabled button drops the focus: a desktop's tiles are until the board is over.
  const disabled = wide ? state === "dead" : !pickable;
  // One line for a lone word, so a long one shrinks to fit rather than breaking in two.
  const lines = (text.text.includes(" ") ? 2 : 1) + (text.reading ? 1 : 0);

  return (
    <Animated.View style={[styles.tileSlot, moving]}>
      <Pressable
        accessibilityRole="button"
        {...pressedProps(selected)}
        aria-disabled={disabled}
        disabled={disabled}
        onPress={onPick}
        style={({ hovered }) => [
          styles.tile,
          wide && styles.wideTile,
          wide && hovered && pickable && styles.wideHover,
          selected && styles.selected,
          wide && selected && [styles.wideSelected, still && styles.unmoved],
          MARK[state],
          wide && state === "dead" && styles.flat,
        ]}
      >
        <LangText
          t={text}
          numberOfLines={font === null ? lines : undefined}
          adjustsFontSizeToFit
          minimumFontScale={0.6}
          readingStyle={font !== null && { fontSize: TILE_READING }}
          style={[
            styles.text,
            font !== null && [
              styles.webText,
              { fontSize: font, lineHeight: font * line },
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
  // The website's desktop board: its fuse along the top edge, then the tiles, clear of their shadows.
  wideArea: { gap: 0, paddingHorizontal: 0, paddingBottom: 0 },
  wideGrid: {
    gap: WIDE.gap,
    paddingTop: WIDE.area.top,
    paddingRight: WIDE.area.right,
    paddingBottom: WIDE.area.bottom,
    paddingLeft: WIDE.area.left,
  },
  wideRow: { gap: WIDE.gap },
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
  wideTile: { paddingHorizontal: WIDE.padX, paddingVertical: WIDE.padY },
  wideHover: { backgroundColor: colors.strip },
  wideSelected: wideShadow(6, colors.ink),
  unmoved: { transform: [] },
  // A browser keeps a shadow that is only left undefined.
  flat: { boxShadow: "none" },
  // Its edge takes no room of its own, so its row's tiles keep their width.
  wideGone: {
    paddingHorizontal: 0,
    borderWidth: 0,
    boxShadow: `inset 0 0 0 ${String(BORDER)}px ${colors.strip}`,
  },
  // A pair that has left the board keeps its tiles' room.
  gone: {
    backgroundColor: "transparent",
    borderColor: colors.strip,
    boxShadow: undefined,
  },
  text: {
    fontSize: TEXT,
    lineHeight: TEXT * LINE,
    color: colors.ink,
    textAlign: "center",
  },
  // No wider than its tile, so a word too long for it breaks.
  webText: { maxWidth: "100%" },
  deadText: { color: colors.muted },
});
