"use server";

import { updateTag } from "next/cache";

import { currentUserId } from "../../../server/auth";
import { BESTS_TAG } from "../../../server/data/bests";
import { writeBest } from "./bestWrite";

/** Save a best score to the signed-in account. False when there is no account to keep it. */
export async function saveAccountBest(entry: unknown): Promise<boolean> {
  const userId = await currentUserId();

  if (!userId || !(await writeBest(userId, entry))) {
    return false;
  }

  updateTag(BESTS_TAG);

  return true;
}
