import { isPackId } from "@fluency-arcade/core/packs/index";

import { currentUserId } from "../auth.ts";
import {
  readLessonsDone,
  writeLessonsDone,
} from "../features/lessons/data/lessonsDone.ts";
import { lessonsGet, lessonsPost } from "../features/lessons/lessonsRoute.ts";

/** The word lessons the signed-in account has done in one pack, as the website's LESSONS reads them (ADR 0042). */
export const GET = lessonsGet({ currentUserId, isPackId, readLessonsDone });

/**
 * Add done word lessons to the signed-in account: the same write as the
 * website's `addLessons` server action. The website's copy is private to
 * each browser's router, so nothing is expired here: it shows them on its
 * next load.
 */
export const POST = lessonsPost({ currentUserId, isPackId, writeLessonsDone });
