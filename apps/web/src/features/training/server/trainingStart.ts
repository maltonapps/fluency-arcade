"use server";

import type { Training } from "@fluency-arcade/core/features/training/training";
import { TRAINING_TAG } from "@fluency-arcade/server/cacheTags";
import { trainingDeps } from "@fluency-arcade/server/features/training/data/training";
import { startTrainingOf } from "@fluency-arcade/server/features/training/trainingOf";
import { updateTag } from "next/cache";

import { signedInUserId } from "@/server/signedIn";

/** START: deals the signed-in account's training for today, or gives back the one it started. Null for a guest, and for an account that may not play it. */
export async function startTraining(input: unknown): Promise<Training | null> {
  const userId = await signedInUserId();
  const dealt =
    userId && (await startTrainingOf(trainingDeps, userId, input, new Date()));

  updateTag(TRAINING_TAG);

  return dealt || null;
}
