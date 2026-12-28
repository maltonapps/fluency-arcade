"use server";

import { writeBest } from "@fluency-arcade/server/features/account/bestWrite";
import { playedAs } from "@fluency-arcade/server/playedAs";
import { updateTag } from "next/cache";

import { BESTS_TAG } from "../../../server/data/bestsPage";
import { signedInUserId } from "../../../server/signedIn";

/** Save a best score to the signed-in account, `account` being the one it was played as. False when that is no longer the one signed in. */
export async function saveAccountBest(
  account: unknown,
  entry: unknown,
): Promise<boolean> {
  const userId = playedAs(await signedInUserId(), account);

  if (!userId || !(await writeBest(userId, entry))) {
    return false;
  }

  updateTag(BESTS_TAG);

  return true;
}
