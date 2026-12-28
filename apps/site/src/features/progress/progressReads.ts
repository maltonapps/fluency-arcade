import {
  type BreakdownRow,
  breakdownsOf,
  rowKeys,
  type ShownBreakdown,
} from "@fluency-arcade/core/features/progress-page/breakdown";
import { breakdownFromJson } from "@fluency-arcade/core/features/progress-page/breakdownJson";
import {
  offeredIds,
  type OfferedRows,
  offeredRows,
} from "@fluency-arcade/core/features/progress-page/offeredRows";
import {
  type Progress,
  progressFromJson,
} from "@fluency-arcade/core/features/progress-page/progressJson";
import {
  namesPremium,
  readBy,
  readWindow,
} from "@fluency-arcade/core/features/progress-page/progressParams";
import type { ProgressWindow } from "@fluency-arcade/core/features/progress-page/progressSeries";
import { boardsFromJson } from "@fluency-arcade/core/features/wordbook/boardsJson";
import {
  type Findings,
  findingsOf,
  type FoundPack,
  foundPack,
} from "@fluency-arcade/core/features/wordbook/findings";
import {
  breakdownAddress,
  progressAddress,
  wordbookAddress,
} from "@fluency-arcade/core/lib/apiAddresses";
import { isRecord } from "@fluency-arcade/core/lib/jsonGuards";
import { getPackShell, loadPack } from "@fluency-arcade/core/packs/index";
import type { LanguagePack, PackShell } from "@fluency-arcade/core/packs/types";

import { type AccountRead, orFailed } from "../account/accountApi.ts";

/** The findings, with the items they name. */
type Found = { findings: Findings; pack: FoundPack };

/** What the page shows of the player's progress: what its address asks for, and each part's read on its way. */
export interface ProgressPageData {
  window: ProgressWindow;
  by: ShownBreakdown;
  pack: PackShell;
  offered: OfferedRows;
  locked: boolean;
  progress: Promise<Progress | "failed">;
  /** Null when they fail: the page leaves them out, as today's. */
  found: Promise<Found | null>;
  /** Null while the breakdown is locked: it is never asked for. */
  rows: Promise<BreakdownRow[] | "failed"> | null;
}

/** The Wordbook route's boards, the part of its answer this page shows. */
const wordbookFromJson = (json: unknown) =>
  isRecord(json) ? boardsFromJson(json.boards) : null;

async function readFound(
  read: AccountRead,
  pack: LanguagePack,
): Promise<Found | null> {
  const boards = await orFailed(
    read(wordbookAddress(pack.meta.id), wordbookFromJson),
  );

  if (boards === "failed") {
    return null;
  }

  const findings = findingsOf(pack, boards.today);

  return { findings, pack: foundPack(pack, findings) };
}

/**
 * Whether a free account's premium stats are locked here: the progress route
 * says, as it depends on having played the pack. While that can't be read
 * they show locked, never as empty.
 */
async function isLocked(progress: Promise<Progress | "failed">) {
  const read = await progress;

  return read === "failed" || read.locked === true;
}

/**
 * The Progress page of the player `read` reads as, in a pack, at an address's
 * `params`. Only a free account waits for its figures first, to know what is
 * locked. "premium" when the address names a part locked for it.
 */
export async function readProgressPage(
  read: AccountRead,
  {
    packId,
    free,
    params,
  }: { packId: string; free: boolean; params: Record<string, string> },
): Promise<ProgressPageData | "premium"> {
  const window = readWindow(params);
  const pack = await loadPack(packId);
  const offered = offeredRows(pack);
  const ids = offeredIds(offered);
  const by = readBy(params, breakdownsOf(ids), "skill");
  const progress = orFailed(
    read(progressAddress(packId, window), progressFromJson),
  );
  const found = readFound(read, pack);
  const locked = free && (await isLocked(progress));

  if (locked && namesPremium(params)) {
    return "premium";
  }

  return {
    window,
    by,
    pack: getPackShell(packId),
    offered,
    locked,
    progress,
    found,
    rows: locked
      ? null
      : orFailed(
          read(breakdownAddress(packId, window, by), (json) =>
            breakdownFromJson(json, rowKeys(by, ids)),
          ),
        ),
  };
}
