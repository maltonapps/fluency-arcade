/**
 * A card (#598): one item in one prompt kind, worked out by replaying the
 * account's answers to it through FSRS (`ts-fsrs`, its default parameters).
 * The only place that calls `ts-fsrs`; the draw order, the Wordbook's labels
 * and the due forecast all build on `cardOf`.
 */
import {
  type Card as FsrsCard,
  createEmptyCard,
  dateDiffInDays,
  fsrs,
  type FSRSState,
  Rating,
} from "ts-fsrs";

/** The recall chance FSRS schedules for: a card below it is due. */
const DESIRED_RECALL = 0.9;

/** The four ratings a flashcard is given after it flips, as in Anki (#764). */
export const RATINGS = ["again", "hard", "good", "easy"] as const;
export type CardRating = (typeof RATINGS)[number];

const FSRS_RATING = {
  again: Rating.Again,
  hard: Rating.Hard,
  good: Rating.Good,
  easy: Rating.Easy,
} as const satisfies Record<CardRating, Rating>;

/**
 * One answer from the round log: right, or a miss (wrong or too slow), and
 * its rating (a flashcard's, or Hard for a right answer picked from four,
 * #1246); null or left out for any other round, which counts right as Good
 * and a miss as Again.
 */
export interface CardAnswer {
  at: Date;
  right: boolean;
  rating?: CardRating | null;
}

const fsrsRating = (answer: CardAnswer) =>
  answer.rating
    ? FSRS_RATING[answer.rating]
    : answer.right
      ? Rating.Good
      : Rating.Again;

/** Where a card stands now. */
export interface Card {
  /** How likely the player is to remember it now, 0 to 1. */
  recall: number;
  /** How many days the memory lasts. */
  stability: number;
  /**
   * When its recall chance falls under `DESIRED_RECALL`, so when it comes
   * DUE if its last answer was right: from the last answer, the first whole
   * day past its interval (its stability at 90%), as FSRS counts recall in
   * whole days elapsed (ADR 0039). Not FSRS's own due time, which keeps a
   * card only ever answered Hard (picked, #1246) in a learning step.
   */
  due: Date;
  /** Whether the last answer was right. */
  lastRight: boolean;
  /** The last miss; null if it was never missed. */
  lastMissedAt: Date | null;
}

const scheduler = fsrs({ request_retention: DESIRED_RECALL });

/** Days per day of stability to `DESIRED_RECALL`: FSRS's own interval modifier (1 at 90%). */
const INTERVAL_MODIFIER = scheduler.calculate_interval_modifier(DESIRED_RECALL);

const DAY_MS = 86_400_000;

/**
 * When a card answered at `at` comes DUE: its recall chance falls under
 * `DESIRED_RECALL` on the first whole day past its interval (its stability
 * at 90%), as FSRS counts recall in whole days elapsed (ADR 0039).
 */
const dueAfter = (at: number, stability: number): Date =>
  new Date(at + (Math.floor(stability * INTERVAL_MODIFIER) + 1) * DAY_MS);

/** What `Card` reads from the card just after one answer, times in ms. */
type Step = {
  at: number;
  stability: number;
  right: boolean;
  /** The last miss; `-Infinity` before the first. */
  missedAt: number;
};

/** The answers oldest first: a copy sorted in place, as React Native's Hermes has no `toSorted`. */
const inOrder = (answers: readonly CardAnswer[]) =>
  [...answers].sort((a, b) => a.at.getTime() - b.at.getTime());

/**
 * Each answer as a review at its own time, oldest first, same-day ones
 * included; a rating as itself, else right is Good and a miss is Again. One
 * step per answer. It asks FSRS for the memory alone (`next_state`), the same
 * as its scheduler's card has: the scheduler makes every rating's card, date
 * and log, 3 KB for each of an account's answers (#1563).
 */
function* replay(answers: readonly CardAnswer[]): Generator<Step> {
  let memory: FSRSState | null = null;
  let last: Date | null = null;
  let missedAt = -Infinity;

  for (const answer of inOrder(answers)) {
    memory = scheduler.next_state(
      memory,
      last ? dateDiffInDays(last, answer.at) : 0,
      fsrsRating(answer),
    );
    last = answer.at;
    missedAt = answer.right ? missedAt : answer.at.getTime();

    yield {
      at: answer.at.getTime(),
      stability: memory.stability,
      right: answer.right,
      missedAt,
    };
  }
}

const cardAfter = (step: Step, now: Date): Card => ({
  // FSRS's `get_retrievability` of an answered card, which counts whole days.
  recall: scheduler.forgetting_curve(
    Math.max(Math.floor((now.getTime() - step.at) / DAY_MS), 0),
    step.stability,
  ),
  stability: step.stability,
  due: dueAfter(step.at, step.stability),
  lastRight: step.right,
  lastMissedAt: step.missedAt === -Infinity ? null : new Date(step.missedAt),
});

/** The card after `answers` (at least one), as of `now`. */
export function cardOf(answers: readonly CardAnswer[], now: Date): Card {
  let last: Step | null = null;

  for (const step of replay(answers)) {
    last = step;
  }

  if (!last) {
    throw new Error("cardOf needs at least one answer");
  }

  return cardAfter(last, now);
}

/**
 * When the card would come back after each rating given `now`, after
 * `answers` (none for a card never answered), for the flashcard's rating
 * buttons: AGAIN's is FSRS's own learning step, since the session deals the
 * card again; the others' are when it comes DUE, as every other screen
 * shows (`dueAfter`, ADR 0039).
 */
export function comeBackTimes(
  answers: readonly CardAnswer[],
  now: Date,
): Record<CardRating, Date> {
  // FSRS's own card, as AGAIN's learning step depends on more than the memory.
  const card = inOrder(answers).reduce<FsrsCard | null>(
    (before, answer) =>
      scheduler.next(
        before ?? createEmptyCard(answer.at),
        answer.at,
        fsrsRating(answer),
      ).card,
    null,
  );
  const preview = scheduler.repeat(card ?? createEmptyCard(now), now);

  const at = now.getTime();

  return {
    again: preview[Rating.Again].card.due,
    hard: dueAfter(at, preview[Rating.Hard].card.stability),
    good: dueAfter(at, preview[Rating.Good].card.stability),
    easy: dueAfter(at, preview[Rating.Easy].card.stability),
  };
}

/**
 * The card at any moment, from the answers up to it (null before the
 * first): `answers` go through FSRS once, so the Progress page (#596) reads
 * a card at every point of a chart without replaying them each time.
 */
export function cardTimeline(
  answers: readonly CardAnswer[],
): (now: Date) => Card | null {
  // Each part of the steps in an array of its own: a third of the memory of a step for every answer of an account (#1563).
  const at: number[] = [];
  const stability: number[] = [];
  const right: boolean[] = [];
  const missedAt: number[] = [];

  for (const step of replay(answers)) {
    at.push(step.at);
    stability.push(step.stability);
    right.push(step.right);
    missedAt.push(step.missedAt);
  }

  return (now) => {
    const i = at.findLastIndex((t) => t <= now.getTime());

    return i < 0
      ? null
      : cardAfter(
          {
            at: at[i],
            stability: stability[i],
            right: right[i],
            missedAt: missedAt[i],
          },
          now,
        );
  };
}

/** Due: its recall chance is under `DESIRED_RECALL`, or its last answer was a miss. */
export const isDue = (card: Card): boolean =>
  !card.lastRight || card.recall < DESIRED_RECALL;
