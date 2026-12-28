/**
 * Daily training's rules (#1436): its sets as an account keeps them, who may
 * play today's, and a set's result from its rounds. The sets are worked out
 * in `./trainingMix.ts`. Both apps and the server read them here.
 */
import type { MinigameId } from "../../game/minigames/shared/ids.ts";
import type { Direction, Reason, WordLevel } from "../../game/types.ts";
import type { Topic } from "../../packs/topics.ts";
import type { WeakWayKind } from "../wordbook/weakWay.ts";

/** The practice drills a set can be played in. */
export type TrainingGame = Extract<
  MinigameId,
  "multiple-choice" | "matching-pairs" | "gap-guard" | "word-strike"
>;

/** Why a set's words are in today's training. */
export type TrainingReason =
  | { kind: "due" }
  | { kind: "trouble" }
  | { kind: "topic"; topic: Topic }
  /** The weakest way of answering; no drill asks by ear. */
  | { kind: "way"; way: Exclude<WeakWayKind, "listening"> }
  /** Words never answered, for the time the others leave. */
  | { kind: "new" };

/** One set of a training, as dealt and kept with the account. */
export type TrainingSet = {
  reason: TrainingReason;
  game: TrainingGame;
  /** Word Strike's; null for the other games, which have none. */
  direction: Direction | null;
  itemIds: string[];
  /** About how long it takes, at the player's typical answer times. */
  ms: number;
  /** The words right the first time they were asked; null until the set is finished. */
  right: string[] | null;
};

/** A training as it is played: its UTC day, which it keeps past midnight, and its sets. */
export type Training<S extends TrainingSet = TrainingSet> = {
  day: string;
  sets: S[];
};

/** A set as the phone app reads it, with its place in the training as dealt: the app leaves out a set it can't play. */
export type PlacedSet = TrainingSet & { place: number };

/**
 * Whether the account may play today's training: with premium, for the
 * account's first in any pack, and to finish one it started today.
 */
export const mayTrain = ({
  premium,
  startedToday,
  trained,
}: {
  premium: boolean;
  startedToday: boolean;
  /** Whether it has ever started a training. */
  trained: boolean;
}): boolean => premium || startedToday || !trained;

/** The sets still to be finished. */
export const setsLeft = <S extends TrainingSet>(sets: readonly S[]): S[] =>
  sets.filter((s) => s.right === null);

export const trainingDone = (sets: readonly TrainingSet[]): boolean =>
  sets.length > 0 && setsLeft(sets).length === 0;

/** ABOUT n MIN for these sets. */
export const trainingMinutes = (sets: readonly TrainingSet[]): number =>
  Math.max(1, Math.round(sets.reduce((sum, s) => sum + s.ms, 0) / 60_000));

/** A round as a set's result reads it. */
export type TrainingRound = { itemId: string; outcome: Reason };

/**
 * Whether a round settles its word for the set, so it isn't asked again: any
 * answer, but a wrong pair in Matching pairs leaves the word on its board.
 */
const settles = (game: MinigameId, outcome: Reason): boolean =>
  game !== "matching-pairs" || outcome !== "wrong";

/** Each word's first outcome, in the order they were first asked. */
export function firstOutcomes(
  rounds: readonly TrainingRound[],
): Map<string, Reason> {
  const first = new Map<string, Reason>();

  for (const { itemId, outcome } of rounds) {
    if (!first.has(itemId)) {
      first.set(itemId, outcome);
    }
  }

  return first;
}

/** Whether these rounds have settled every word of the set. */
export function asksAll(
  itemIds: readonly string[],
  game: MinigameId,
  rounds: readonly TrainingRound[],
): boolean {
  const settled = new Set(
    rounds.filter((r) => settles(game, r.outcome)).map((r) => r.itemId),
  );

  return itemIds.every((id) => settled.has(id));
}

/**
 * The result of a set from the drill played for it: its words right the
 * first time they were asked, in the set's order. Null when the drill isn't
 * this set's, or was left before its last word.
 */
export function setResult(
  set: TrainingSet,
  played: {
    game: string;
    direction: Direction | null;
    rounds: readonly TrainingRound[];
  },
): string[] | null {
  if (
    played.game !== set.game ||
    played.direction !== set.direction ||
    !played.rounds.every((r) => set.itemIds.includes(r.itemId)) ||
    !asksAll(set.itemIds, set.game, played.rounds)
  ) {
    return null;
  }

  const first = firstOutcomes(played.rounds);

  return set.itemIds.filter((id) => first.get(id) === "correct");
}

/** RIGHT AT LAST: TROUBLE WORDS' words right this time. */
export const rightAtLast = (sets: readonly TrainingSet[]): string[] =>
  sets.flatMap((s) => (s.reason.kind === "trouble" ? (s.right ?? []) : []));

/** Today's sets as they would be dealt at each word level, which only the device knows: they differ in NEW WORDS. */
export type TrainingMixes<S extends TrainingSet = TrainingSet> = Record<
  WordLevel,
  S[]
>;

/** What the start screen reads: today's training as dealt, or as START would deal it now. */
export type TrainingView<S extends TrainingSet = TrainingSet> = {
  /** The server's UTC day. */
  day: string;
  /** Whether START plays it; else GET PREMIUM stands in its place. */
  open: boolean;
} & ({ kept: S[]; mixes: null } | { kept: null; mixes: TrainingMixes<S> });

/** What the phone app's hub knows of today's training in the chosen pack. */
export type TrainingToday = {
  /** The server's UTC day. */
  day: string;
  done: boolean;
  /** GET PREMIUM stands in START's place: the card has the padlock. */
  locked: boolean;
};
