"use server";

import { writeLessonsDone } from "@fluency-arcade/server/features/lessons/data/lessonsDone";
import { playedAs } from "@fluency-arcade/server/playedAs";
import { updateTag } from "next/cache";

import { signedInUserId } from "@/server/signedIn";

import { LESSONS_TAG } from "./data/lessonsDonePage";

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
  const userId = playedAs(await signedInUserId(), account);

  if (!userId) {
    return false;
  }

  await writeLessonsDone(userId, packId, done);
  updateTag(LESSONS_TAG);

  return true;
}
