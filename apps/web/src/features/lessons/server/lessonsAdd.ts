"use server";

import { updateTag } from "next/cache";

import { currentUserId } from "@/server/auth";
import { playedAs } from "@/server/playedAs";

import { LESSONS_TAG, writeLessonsDone } from "./data/lessonsDone";

/**
 * Adds done word lessons to the signed-in account, `account` being the one
 * the page sending them shows. False when that is no longer the one signed
 * in. Adding a lesson twice changes nothing.
 */
export async function addLessons(
  account: unknown,
  packId: unknown,
  done: unknown,
): Promise<boolean> {
  const userId = playedAs(await currentUserId(), account);

  if (!userId) {
    return false;
  }

  await writeLessonsDone(userId, packId, done);
  updateTag(LESSONS_TAG);

  return true;
}
