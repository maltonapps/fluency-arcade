"use server";

import { updateTag } from "next/cache";

import { BESTS_TAG } from "../../../server/data/bestsPage";
import { playedAs } from "../../../server/playedAs";
import { signedInUserId } from "../../../server/signedIn";
import { writeBest } from "./bestWrite";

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
