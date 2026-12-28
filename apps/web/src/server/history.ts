"use server";

import { writeDuel } from "@fluency-arcade/server/duelWrite";
import { playedAs } from "@fluency-arcade/server/playedAs";
import { updateTag } from "next/cache";

import { signedInUserId } from "./signedIn";

/**
 * Record a finished or abandoned duel in the signed-in account's word
 * history, `account` being the one it was played as. False when that account
 * is no longer the one signed in: nothing is kept. True for a duel sent
 * before, and for one that doesn't match the pack: it is dropped, as sending
 * it again (TRY AGAIN) could never keep it.
 */
export async function recordDuel(
  account: unknown,
  input: unknown,
): Promise<boolean> {
  const userId = playedAs(await signedInUserId(), account);

  if (!userId) {
    return false;
  }

  // This also clears the browser's cached pages: the Wordbook, and the hub's daily card after a run that counted.
  for (const tag of await writeDuel(userId, input)) {
    updateTag(tag);
  }

  return true;
}
