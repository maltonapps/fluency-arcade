import type { Breakdown } from "@fluency-arcade/core/features/progress-page/breakdown";
import type { ProgressWindow } from "@fluency-arcade/core/features/progress-page/progressSeries";
import { findingsOf } from "@fluency-arcade/core/features/wordbook/findings";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import {
  lockBoards,
  lockProgress,
} from "@fluency-arcade/server/features/premium/lockedStats";

import { loadWordbookBoards } from "@/features/wordbook/server/wordbookPage";

import { loadBreakdown, loadProgress } from "./progressPage";

import "server-only";

/** A page read, or "failed" when it throws: the part shows the load-failed line and RETRY, and the cause goes to the server log. */
async function orFailed<T>(read: Promise<T>) {
  try {
    return await read;
  } catch (error) {
    console.error(error);

    return "failed" as const;
  }
}

/** The window's figures, less a free account's locked ones (#1435). */
export async function readFigures(
  packId: string,
  window: ProgressWindow,
  locked: boolean,
) {
  const progress = await orFailed(loadProgress(packId, window));

  return progress && progress !== "failed" && locked
    ? lockProgress(progress, window)
    : progress;
}

/** The Wordbook's findings for `pack`, less a free account's locked ones; null when they fail. */
export async function readFindings(
  packId: string,
  pack: LanguagePack,
  locked: boolean,
) {
  const boards = await orFailed(loadWordbookBoards(packId));

  if (!boards || boards === "failed") {
    return null;
  }

  return findingsOf(pack, (locked ? lockBoards(boards) : boards).today);
}

/** One breakdown's rows; a free account's page never asks for them. */
export const readTable = (
  packId: string,
  window: ProgressWindow,
  by: Breakdown,
) => orFailed(loadBreakdown(packId, window, by));
