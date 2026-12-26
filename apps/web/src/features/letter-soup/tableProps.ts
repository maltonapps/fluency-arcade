import { LETTER_SOUP } from "@fluency-arcade/core/config/letterSoup";
import type { Difficulty } from "@fluency-arcade/core/game/types";
import type { CSSProperties } from "react";

import s from "./letterSoup.module.css";

/** The table's own props, the run's and its skeleton's: its stylesheet shares the room out by the difficulty's pot and clues. */
export function tableProps(difficulty: Difficulty) {
  const { side, words } = LETTER_SOUP.pots[difficulty];

  return {
    className: s.table,
    "data-difficulty": difficulty,
    style: { "--side": side, "--words": words } as CSSProperties,
  };
}
