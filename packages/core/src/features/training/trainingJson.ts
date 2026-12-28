/**
 * Reads the training routes' JSON (#1463), for the mobile app. A set of a
 * kind or game this build doesn't know, from a later server, is left out.
 */
import { DIRECTIONS } from "../../config/game.ts";
import { isRecord, listFromJson } from "../../lib/jsonGuards.ts";
import { TOPICS } from "../../packs/topics.ts";
import type {
  PlacedSet,
  Training,
  TrainingGame,
  TrainingReason,
  TrainingSet,
  TrainingToday,
  TrainingView,
} from "./training.ts";

const GAMES = [
  "multiple-choice",
  "matching-pairs",
  "gap-guard",
  "word-strike",
] as const satisfies readonly TrainingGame[];

const WAYS = [
  "toTarget",
  "toBase",
  "gap",
  "typing",
] as const satisfies readonly Extract<TrainingReason, { kind: "way" }>["way"][];

function reasonFromJson(v: unknown): TrainingReason | null {
  if (!isRecord(v)) {
    return null;
  }

  switch (v.kind) {
    case "due":
    case "trouble":
    case "new":
      return { kind: v.kind };

    case "topic": {
      const topic = TOPICS.find((t) => t === v.topic);

      return topic ? { kind: "topic", topic } : null;
    }

    case "way": {
      const way = WAYS.find((w) => w === v.way);

      return way ? { kind: "way", way } : null;
    }

    default:
      return null;
  }
}

const idsFromJson = (v: unknown) =>
  listFromJson(v, (id) => (typeof id === "string" ? id : null));

function setFromJson(v: unknown): TrainingSet | null {
  if (!isRecord(v)) {
    return null;
  }

  const reason = reasonFromJson(v.reason);
  const game = GAMES.find((g) => g === v.game);
  const direction = DIRECTIONS.find((d) => d === v.direction) ?? null;
  const itemIds = idsFromJson(v.itemIds);
  const right = idsFromJson(v.right);

  if (
    !reason ||
    !game ||
    (v.direction !== null && !direction) ||
    !itemIds?.length ||
    typeof v.ms !== "number" ||
    (v.right !== null && !right)
  ) {
    return null;
  }

  return { reason, game, direction, itemIds, ms: v.ms, right };
}

/** The sets this app can play, each with its place among all of them. */
const setsFromJson = (v: unknown): PlacedSet[] | null =>
  Array.isArray(v)
    ? v.flatMap((sent, place) => {
        const set = setFromJson(sent);

        return set ? [{ ...set, place }] : [];
      })
    : null;

/** START's answer: today's training as it is played. Null when it isn't one. */
export function trainingFromJson(v: unknown): Training<PlacedSet> | null {
  if (!isRecord(v) || typeof v.day !== "string") {
    return null;
  }

  const sets = setsFromJson(v.sets);

  return sets && { day: v.day, sets };
}

/** The start screen's training: as kept, or as START would deal it at each word level. Null when it doesn't read. */
export function trainingViewFromJson(
  v: unknown,
): TrainingView<PlacedSet> | null {
  if (
    !isRecord(v) ||
    typeof v.day !== "string" ||
    typeof v.open !== "boolean"
  ) {
    return null;
  }

  const { day, open } = v;
  const kept = setsFromJson(v.kept);

  if (kept) {
    return { day, open, kept, mixes: null };
  }

  const mixes = isRecord(v.mixes) ? v.mixes : {};
  const one = setsFromJson(mixes[1]);
  const two = setsFromJson(mixes[2]);
  const three = setsFromJson(mixes[3]);

  return one && two && three
    ? { day, open, kept: null, mixes: { 1: one, 2: two, 3: three } }
    : null;
}

/** What the hub's TRAINING card shows. Null when it doesn't read. */
export const trainingTodayFromJson = (v: unknown): TrainingToday | null =>
  isRecord(v) &&
  typeof v.day === "string" &&
  typeof v.done === "boolean" &&
  typeof v.locked === "boolean"
    ? { day: v.day, done: v.done, locked: v.locked }
    : null;
