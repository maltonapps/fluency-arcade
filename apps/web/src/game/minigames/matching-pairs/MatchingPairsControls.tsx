"use client";

import {
  type AnimatingPair,
  type TileSide,
  type TileState,
  tileState,
} from "@fluency-arcade/core/game/matchBoard";
import {
  type PickedTile,
  pickTile,
  tileId,
} from "@fluency-arcade/core/game/minigames/shared/pickTile";
import type { LangText, MatchBoard } from "@fluency-arcade/core/game/types";
import { useTranslations } from "next-intl";
import { useState } from "react";

import {
  wordBreakStyle,
  WordWithReading,
} from "@fluency-arcade/web-ui/components/LangSpan.tsx";
import { Button } from "@fluency-arcade/web-ui/components/ui/Button.tsx";
import { useEscape } from "@fluency-arcade/web-ui/lib/useEscape.ts";

import type { ControlsProps } from "../../types";
import { useTileFocus } from "../shared/useTileFocus";

import styles from "@/features/duel/game.module.css";

const MARK_CLASS: Partial<Record<TileState, string>> = {
  right: styles.matchRight,
  wrong: styles.matchWrong,
  dead: styles.matchDead,
};

/** No pair animating; one array for every render, so the focus effect keyed on it doesn't re-run each time. */
const NO_PAIRS: readonly AnimatingPair[] = [];

/** One tile on the board: a pair's word or its meaning. */
function MatchTile({
  text,
  state,
  selected,
  pickable,
  onPick,
}: {
  text: LangText;
  state: TileState;
  selected: boolean;
  pickable: boolean;
  onPick: () => void;
}) {
  const mark = MARK_CLASS[state] ?? "";

  return (
    <Button
      silent
      className={`${styles.matchTile} ${selected ? styles.matchSelected : ""} ${mark}`}
      lang={text.lang}
      dir={text.dir}
      style={wordBreakStyle(text)}
      aria-pressed={pickable ? selected : undefined}
      // Tiles stay focusable (aria-disabled) between rounds, so focus isn't dropped to the page; picks are guarded instead.
      aria-disabled={!pickable || undefined}
      onClick={onPick}
    >
      <WordWithReading text={text.text} reading={text.reading} />
    </Button>
  );
}

export function MatchingPairsControls({
  round,
  animating = NO_PAIRS,
  phase,
  outcome,
  onSubmit,
}: ControlsProps) {
  const t = useTranslations();

  const board = round.board;
  // The tile picked first, kept while its board is on: a new board has new tiles.
  const [picked, setPicked] = useState<
    (PickedTile & { tiles: MatchBoard["tiles"] }) | null
  >(null);
  const selected = picked && picked.tiles === board?.tiles ? picked : null;
  const selectedId = selected && tileId(selected.itemId, selected.side);
  const live = phase === "playing";
  // The ready screen and countdown show no tiles, so they don't give the board away.
  const waiting = phase === "idle" || phase === "countdown";
  const gridRef = useTileFocus(phase, board?.tiles, animating);

  // Escape drops a first pick, before anything else would take it.
  useEscape(() => setPicked(null), {
    enabled: live && selected !== null,
    inner: true,
  });

  if (!board || waiting) {
    return null;
  }

  const pairOf = (itemId: string) =>
    board.pairs.find((p) => p.itemId === itemId);

  const stateOf = (itemId: string, side: TileSide) =>
    tileState(board, animating, outcome?.reason === "timeout", itemId, side);

  const pick = (itemId: string, side: TileSide) => {
    if (!live || stateOf(itemId, side) !== "free") {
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

  return (
    <div
      ref={gridRef}
      className={styles.matchGrid}
      role="group"
      aria-label={t("matchBoardLabel")}
    >
      {board.tiles.map(({ itemId, side }) => {
        const id = tileId(itemId, side);
        const state = stateOf(itemId, side);

        if (state === "gone") {
          return (
            <span key={id} className={styles.matchGap} aria-hidden="true" />
          );
        }

        const pair = pairOf(itemId);

        if (!pair) {
          return null;
        }

        return (
          <MatchTile
            key={id}
            text={side === "word" ? pair.word : pair.meaning}
            state={state}
            selected={selectedId === id}
            pickable={live && state === "free"}
            onPick={() => pick(itemId, side)}
          />
        );
      })}
    </div>
  );
}
