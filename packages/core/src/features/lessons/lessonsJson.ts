/**
 * The finished lessons route's JSON, `/api/packs/[packId]/lessons` (#1519):
 * what it answers and what it is sent, so the apps and the server share it.
 */
import { isRecord } from "../../lib/jsonGuards.ts";
import { type LessonsDone, lessonsDoneOf } from "./lessonsDone.ts";

/** What the route answers: the word lessons the account has done in the pack. */
export type LessonsRead = { done: LessonsDone };

/** What the route is sent: lessons to add, and the id of the account they were done as. */
export type LessonsSend = { account: string; done: LessonsDone };

/** `v` as lessons by topic, an unknown topic or number left out; null when it isn't an object of topics. */
const doneFromJson = (v: unknown): LessonsDone | null =>
  isRecord(v) && !Array.isArray(v) ? lessonsDoneOf(v) : null;

/** The route's answer; null when it doesn't read, which isn't an account with no lessons done. */
export function lessonsReadFromJson(v: unknown): LessonsRead | null {
  const done = isRecord(v) ? doneFromJson(v.done) : null;

  return done && { done };
}

/** Lessons sent to be added; null when they don't read, or name no account. */
export function lessonsSendFromJson(v: unknown): LessonsSend | null {
  if (!isRecord(v) || typeof v.account !== "string" || !v.account) {
    return null;
  }

  const done = doneFromJson(v.done);

  return done && { account: v.account, done };
}
