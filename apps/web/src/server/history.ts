"use server";

import { updateTag } from "next/cache";

import { currentUserId } from "./auth";
import { writeDuel } from "./duelWrite";

/**
 * Record a finished or abandoned duel in the signed-in account's word
 * history. Does nothing for a duel that doesn't match the pack, nor for one
 * sent before. False when there is no account to keep it (signed out since).
 */
export async function recordDuel(input: unknown): Promise<boolean> {
  const userId = await currentUserId();

  if (!userId) {
    return false;
  }

  // This also clears the browser's cached pages: the Wordbook, and the hub's daily card after a run that counted.
  for (const tag of await writeDuel(userId, input)) {
    updateTag(tag);
  }

  return true;
}
