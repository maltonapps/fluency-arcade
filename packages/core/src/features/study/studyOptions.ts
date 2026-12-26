/**
 * The study screen's options board (#1090, round 72 option A): one row per
 * choice, DECK, LEVEL, DIRECTION, SIZE and TYPE, whose ◂ ▸ step through
 * the values a greyed one is skipped by.
 */
import {
  HISTORY_LIMITS,
  PRACTICE_MIN_MISSED,
  STUDY,
} from "../../config/game.ts";
import type { Direction } from "../../game/types.ts";
import type { FocusKind } from "../wordbook/focusKinds.ts";
import type { StudyExercise } from "./studyExercises.ts";

/** DIRECTION's values, target → base first as a first visit studies: the pack's own two, then BOTH, each card asked one way or the other. */
export type StudyDirection = Direction | "both";
export const STUDY_DIRECTIONS = [
  "toBase",
  "toTarget",
  "both",
] as const satisfies readonly StudyDirection[];

/** Whether DIRECTION can take a value under TYPE: BOTH is for Flashcards only. */
export const directionOpen = (
  direction: StudyDirection,
  type: StudyExercise,
): boolean => direction !== "both" || type === "flashcards";

/**
 * The single direction DIRECTION opens on when DECK opens on DUE: the
 * remembered one, unless it has no card due and the other way has, so
 * DUE never opens empty while cards are due (#1090). `due` counts each
 * way's due cards.
 */
export function openingWay(
  remembered: Direction,
  due: Readonly<Record<Direction, number>>,
): Direction {
  const other = remembered === "toTarget" ? "toBase" : "toTarget";

  return due[remembered] === 0 && due[other] > 0 ? other : remembered;
}

/**
 * What the Wordbook's PRACTISE N DUE hands study mode (#1090, #1329): DUE
 * on BOTH, so the board holds the cards due either way, as the button
 * counts them, not only those due the way the latest misses were in; and
 * that way as the single direction, which a drill (it has no BOTH) plays
 * in: null for a pick that isn't one direction (gap sentences, Matching
 * pairs), which leaves the single direction as it was (#1394). Both apps
 * remember the result as their settings.
 */
export const dueHandOff = (
  kind: FocusKind,
): { direction: Direction | null; both: "both" } => ({
  direction: kind === "toBase" || kind === "toTarget" ? kind : null,
  both: "both",
});

/** SIZE's least value: a drill's practice duel needs `PRACTICE_MIN_MISSED` words (fewer when the deck has fewer). */
export const sizeMin = (type: StudyExercise, count: number): number =>
  Math.min(type === "flashcards" ? 1 : PRACTICE_MIN_MISSED, count);

/** SIZE's greatest value: the deck's `count`, up to the rounds a session can keep (`HISTORY_LIMITS.maxRounds`), which the deal refuses past. */
export const sizeMax = (count: number): number =>
  Math.min(count, HISTORY_LIMITS.maxRounds);

/**
 * How many cards START deals: the size `chosen` (null: not moved yet), held
 * between `sizeMin` and `sizeMax`. It opens at `STUDY.size`, or at
 * all of them when the player arrives from a game over (`all`).
 */
export function sessionSize(
  chosen: number | null,
  count: number,
  all: boolean,
  type: StudyExercise,
): number {
  const size = chosen ?? (all ? count : STUDY.size);

  return Math.max(sizeMin(type, count), Math.min(size, sizeMax(count)));
}

/**
 * The value `delta` steps from `current` in a row's list, wrapping round at
 * either end and skipping those that aren't `open`; `current` when no
 * other is open.
 */
export function stepValue<T>(
  values: readonly T[],
  current: T,
  delta: 1 | -1,
  open: (value: T) => boolean,
): T {
  const from = values.indexOf(current);

  for (let i = 1; i < values.length; i++) {
    const value = values.at((from + delta * i) % values.length);

    if (value !== undefined && open(value)) {
      return value;
    }
  }

  return current;
}
