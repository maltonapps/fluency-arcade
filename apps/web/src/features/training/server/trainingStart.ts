"use server";

import type { Training } from "@fluency-arcade/core/features/training/training";
import { updateTag } from "next/cache";

import { TRAINING_TAG } from "@/server/cacheTags";
import { signedInUserId } from "@/server/signedIn";

import { trainingDeps } from "./data/training";
import { startTrainingOf } from "./trainingOf";

/** START: deals the signed-in account's training for today, or gives back the one it started. Null for a guest, and for an account that may not play it. */
export async function startTraining(input: unknown): Promise<Training | null> {
  const userId = await signedInUserId();
  const dealt =
    userId && (await startTrainingOf(trainingDeps, userId, input, new Date()));

  updateTag(TRAINING_TAG);

  return dealt || null;
}
