import { WORD_LEVELS } from "@fluency-arcade/core/config/game";
import { utcDay } from "@fluency-arcade/core/features/daily/daily";
import type { DuelRecord } from "@fluency-arcade/core/features/duel/duelSchema";
import type { Premium } from "@fluency-arcade/core/features/premium/premium";
import {
  mayTrain,
  setResult,
  type Training,
  trainingDone,
  type TrainingMixes,
  type TrainingSet,
  type TrainingToday,
  type TrainingView,
} from "@fluency-arcade/core/features/training/training";
import { isPackId } from "@fluency-arcade/core/packs/index";
import { z } from "zod";

/** The reads and the one write behind a training, passed in so its rules can be tested without a database (`data/training.ts` passes the real ones). */
export type TrainingDeps = {
  /** The sets kept for the pack and UTC day; null when none was started. */
  readSets: (
    userId: string,
    packId: string,
    day: string,
  ) => Promise<TrainingSet[] | null>;
  /** Whether the account ever started a training, in any pack. */
  readTrained: (userId: string) => Promise<boolean>;
  readPremium: (userId: string, now: Date) => Promise<Premium>;
  readMixes: (
    userId: string,
    packId: string,
    now: Date,
  ) => Promise<TrainingMixes>;
  /** Keeps a training just dealt, unless the pack has one that day; with `onlyFirst`, unless the account has any. */
  keep: (
    userId: string,
    packId: string,
    training: Training,
    onlyFirst: boolean,
  ) => Promise<void>;
};

/** Whether the account may play today's, and what is kept of it. */
async function readToday(
  deps: TrainingDeps,
  userId: string,
  packId: string,
  now: Date,
) {
  const [kept, trained, { onSale, premium }] = await Promise.all([
    deps.readSets(userId, packId, utcDay(now)),
    deps.readTrained(userId),
    deps.readPremium(userId, now),
  ]);

  return {
    kept,
    premium,
    open: onSale && mayTrain({ premium, startedToday: kept !== null, trained }),
  };
}

/** Whether the account's training in this pack is locked today: the hub card's padlock. */
export const trainingLockedOf = async (
  deps: TrainingDeps,
  userId: string,
  packId: string,
  now: Date,
): Promise<boolean> => !(await readToday(deps, userId, packId, now)).open;

/** The phone app's TRAINING card: the hub's two reads on the web in one. */
export async function trainingTodayOf(
  deps: TrainingDeps,
  userId: string,
  packId: string,
  now: Date,
): Promise<TrainingToday> {
  const { kept, open } = await readToday(deps, userId, packId, now);

  return { day: utcDay(now), done: trainingDone(kept ?? []), locked: !open };
}

/** The account's training in this pack today, for its start screen; nothing is kept until START. */
export async function trainingOf(
  deps: TrainingDeps,
  userId: string,
  packId: string,
  now: Date,
): Promise<TrainingView> {
  const day = utcDay(now);
  const { kept, open } = await readToday(deps, userId, packId, now);

  return kept
    ? { day, open, kept, mixes: null }
    : {
        day,
        open,
        kept,
        mixes: await deps.readMixes(userId, packId, now),
      };
}

const startSchema = z.strictObject({
  packId: z.string().refine(isPackId),
  /** The word level kept on the device, for NEW WORDS. */
  level: z.literal(WORD_LEVELS),
});

/**
 * START: today's training, dealt and kept the first time and the same sets
 * after that. Null when the account may not play it, has nothing to ask, or
 * the request doesn't read.
 */
export async function startTrainingOf(
  deps: TrainingDeps,
  userId: string,
  input: unknown,
  now: Date,
): Promise<Training | null> {
  const parsed = startSchema.safeParse(input);

  if (!parsed.success) {
    return null;
  }

  const { packId, level } = parsed.data;
  const day = utcDay(now);
  const { kept, open, premium } = await readToday(deps, userId, packId, now);

  if (!open) {
    return null;
  }

  if (kept) {
    return { day, sets: kept };
  }

  const { [level]: sets } = await deps.readMixes(userId, packId, now);

  if (sets.length === 0) {
    return null;
  }

  await deps.keep(userId, packId, { day, sets }, !premium);

  // Read back: another tab may have started it first, or used up the free one.
  const dealt = await deps.readSets(userId, packId, day);

  return dealt && { day, sets: dealt };
}

/**
 * The set of a training a duel finished: its place, its words right and the
 * day it was dealt, though that may be over by now. Null when the duel
 * finished none.
 */
export async function finishedSetOf(
  { readSets }: Pick<TrainingDeps, "readSets">,
  userId: string,
  { packId, minigameId, direction, rounds, training }: DuelRecord,
): Promise<{ day: string; place: number; right: string[] } | null> {
  if (!training) {
    return null;
  }

  const { day, set: place } = training;
  const set = (await readSets(userId, packId, day))?.at(place);
  const right = set && setResult(set, { game: minigameId, direction, rounds });

  return right ? { day, place, right } : null;
}
