/**
 * The word lessons a player has done (#1299): lesson numbers (from 1) by
 * topic, in one pack. They belong to the account (#1480, ADR 0042); a device
 * stores those done on it and not yet on the account: all of a guest's.
 */
import { WORD_LESSON } from "../../config/game.ts";
import { listPacks } from "../../packs/index.ts";
import { type Topic, TOPICS } from "../../packs/topics.ts";

/** The lessons done in a pack, by topic: each topic's lesson numbers, in order, each once. A topic with none is left out. */
export type LessonsDone = Partial<Record<Topic, number[]>>;

/**
 * The storage key for a pack's done lessons not yet on an account: with no
 * `account` a guest's, which join the account that signs in next; else that
 * account's own, which wait for it and no other reads.
 */
export const lessonsDoneKey = (
  packId: string,
  account: string | null = null,
): string =>
  `word-duel:lessons:${packId}${account === null ? "" : `:${account}`}`;

/** Where a device keeps what it sends `account`, in every pack: the lessons with no name, then the account's own. */
export const heldKeys = (account: string): { packId: string; key: string }[] =>
  listPacks().flatMap(({ id }) => [
    { packId: id, key: lessonsDoneKey(id) },
    { packId: id, key: lessonsDoneKey(id, account) },
  ]);

const isLessonNumber = (v: unknown): v is number =>
  typeof v === "number" &&
  Number.isSafeInteger(v) &&
  v >= 1 &&
  v <= WORD_LESSON.tileSquares;

/** Done lessons with each topic's numbers from `numbersOf`, in order, each once. */
function byTopic(numbersOf: (topic: Topic) => readonly number[]): LessonsDone {
  const done: LessonsDone = {};

  for (const topic of TOPICS) {
    const numbers = new Set(numbersOf(topic));

    if (numbers.size > 0) {
      done[topic] = [...numbers].sort((a, b) => a - b);
    }
  }

  return done;
}

/** Whatever was stored or sent as done lessons; an unknown topic, or a value that isn't a lesson number a topic can have, is dropped. */
export function lessonsDoneOf(value: unknown): LessonsDone {
  if (typeof value !== "object" || value === null) {
    return {};
  }

  const kept = value as Partial<Record<Topic, unknown>>;

  return byTopic((topic) => {
    const numbers = kept[topic];

    return Array.isArray(numbers) ? numbers.filter(isLessonNumber) : [];
  });
}

/** A stored string as done lessons; none when it is unreadable. */
export function parseLessonsDone(raw: string | null): LessonsDone {
  try {
    return lessonsDoneOf(raw ? JSON.parse(raw) : null);
  } catch {
    return {};
  }
}

/** Every lesson done in either set. */
export const joinLessons = (a: LessonsDone, b: LessonsDone): LessonsDone =>
  byTopic((topic) => [...(a[topic] ?? []), ...(b[topic] ?? [])]);

/** The done lessons less those in `sent`. */
export const withoutLessons = (
  done: LessonsDone,
  sent: LessonsDone,
): LessonsDone =>
  byTopic((topic) =>
    (done[topic] ?? []).filter((n) => !sent[topic]?.includes(n)),
  );

/** The done lessons with the topic's lesson `n` (from 1) finished. */
export const withLessonDone = (
  done: LessonsDone,
  topic: Topic,
  n: number,
): LessonsDone => joinLessons(done, { [topic]: [n] });

/** Whether any lesson of any topic is done: false for a player new to the pack's lessons. */
export const anyLessonDone = (done: LessonsDone): boolean =>
  Object.values(done).some((numbers) => numbers.length > 0);

/** How many of a topic's `count` lessons are done; stored numbers past them (the topic's words changed) don't count. */
export const doneIn = (
  done: readonly number[] | undefined,
  count: number,
): number => (done ?? []).filter((n) => n <= count).length;

/** How a topic tile's lesson square shows: done, the next one to do, or still to do. */
export type LessonSquare = "done" | "next" | "todo";

/** A topic tile's lesson squares, one per lesson: done ones, the first not done as the next, the rest to do. */
export function lessonSquares(
  done: readonly number[] | undefined,
  count: number,
): LessonSquare[] {
  const squares = Array.from({ length: count }, (_, i): LessonSquare =>
    done?.includes(i + 1) ? "done" : "todo",
  );
  const next = squares.indexOf("todo");

  return squares.map((s, i) => (i === next ? "next" : s));
}

/** The lesson (from 1) a topic opens on: its first not done, or the first again once all `count` are. */
export const nextLesson = (
  done: readonly number[] | undefined,
  count: number,
): number => lessonSquares(done, count).indexOf("next") + 1 || 1;
