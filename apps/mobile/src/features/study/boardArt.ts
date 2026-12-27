/** The agreed sizes of round 79 option A: a row's height, and the board's padding above and below them. */
export const BOARD_SIZES = { row: 52, padding: 4 } as const;

/** The 3 × 5 chevron of WORDBOOK and the scene's STUDY step: it opens another screen. */
export const CHEVRON_ROWS = ["100", "010", "001", "010", "100"] as const;

/** The 7 × 4 chevron of a row that opens a list. */
export const DOWN_ROWS = ["1000001", "0100010", "0010100", "0001000"] as const;

/** START's play mark, 4 × 7. */
export const PLAY_ROWS = [
  "1000",
  "1100",
  "1110",
  "1111",
  "1110",
  "1100",
  "1000",
] as const;
