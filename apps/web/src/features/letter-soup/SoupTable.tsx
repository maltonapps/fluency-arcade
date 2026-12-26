"use client";

import { LETTER_SOUP } from "@fluency-arcade/core/config/letterSoup";
import type { SoupState } from "@fluency-arcade/core/features/letter-soup/soupRun";
import type { Difficulty } from "@fluency-arcade/core/game/types";
import type { PackShell } from "@fluency-arcade/core/packs/types";

import { ArcadeCountdown } from "@/features/duel/ArcadeCountdown";

import { SoupClues } from "./SoupClues";
import { SoupPot } from "./SoupPot";
import { tableProps } from "./tableProps";

import s from "./letterSoup.module.css";

/**
 * Under the stall: the pot and its clues, side by side on a desktop and a
 * tablet held sideways, the clues on an order slip under the pot otherwise.
 * 3 · 2 · 1 · GO! counts down over the pot's lid.
 */
export function SoupTable({
  state,
  pack,
  difficulty,
  onPress,
}: {
  state: SoupState;
  pack: PackShell;
  /** The pot and clues to show before a bowl is dealt: the ready screen's chip. */
  difficulty: Difficulty;
  onPress: (cell: number) => void;
}) {
  const { phase, count } = state;
  const { side, words } = LETTER_SOUP.pots[difficulty];

  return (
    <div {...tableProps(difficulty)}>
      <div className={s.tableIn}>
        <div className={s.potSlot}>
          <SoupPot state={state} pack={pack} side={side} onPress={onPress} />
          <div className={s.count} role="status" aria-live="assertive">
            {phase === "countdown" && <ArcadeCountdown count={count} />}
          </div>
        </div>
        <SoupClues state={state} words={words} />
      </div>
    </div>
  );
}
