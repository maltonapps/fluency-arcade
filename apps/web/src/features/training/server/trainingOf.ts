import { WORD_LEVELS } from "@fluency-arcade/core/config/game";
import { utcDay } from "@fluency-arcade/core/features/daily/daily";
import type { Premium } from "@fluency-arcade/core/features/premium/premium";
import {
  mayTrain,
  type Training,
  type TrainingSet,
  type TrainingView,
} from "@fluency-arcade/core/features/training/training";
import type { WordLevel } from "@fluency-arcade/core/game/types";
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
  readMix: (
    userId: string,
    packId: string,
    now: Date,
  ) => Promise<TrainingSet[]>;
  readNewWords: (
    userId: string,
    packId: string,
    level: WordLevel,
  ) => Promise<TrainingSet[]>;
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

/** The account's training in this pack today, for its start screen; nothing is kept until START. */
export async function trainingOf(
  deps: TrainingDeps,
  userId: string,
  packId: string,
  now: Date,
): Promise<TrainingView> {
  const day = utcDay(now);
  const { kept, open } = await readToday(deps, userId, packId, now);
  const sets = kept ?? (await deps.readMix(userId, packId, now));

  if (sets.length > 0) {
    return { day, open, sets, newWords: null };
  }

  const [one, two, three] = await Promise.all(
    WORD_LEVELS.map((level) => deps.readNewWords(userId, packId, level)),
  );

  return { day, open, sets, newWords: { 1: one, 2: two, 3: three } };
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

  const mix = await deps.readMix(userId, packId, now);
  const sets =
    mix.length > 0 ? mix : await deps.readNewWords(userId, packId, level);

  if (sets.length === 0) {
    return null;
  }

  await deps.keep(userId, packId, { day, sets }, !premium);

  // Read back: another tab may have started it first, or used up the free one.
  const dealt = await deps.readSets(userId, packId, day);

  return dealt && { day, sets: dealt };
}
