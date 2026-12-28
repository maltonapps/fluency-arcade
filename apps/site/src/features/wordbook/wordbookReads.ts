import {
  cutToKind,
  type KindBook,
  kindOfItem,
} from "@fluency-arcade/core/features/wordbook/bookKinds";
import { withoutTimes } from "@fluency-arcade/core/features/wordbook/withoutTimes";
import type { WordbookDetail } from "@fluency-arcade/core/features/wordbook/wordbook";
import {
  appWordbookFromJson,
  wordStatsFromJson,
} from "@fluency-arcade/core/features/wordbook/wordbookJson";
import {
  wordbookAddress,
  wordStatsAddress,
} from "@fluency-arcade/core/lib/apiAddresses";
import { findItem, loadPack } from "@fluency-arcade/core/packs/index";

import type { ProgressBoards } from "@fluency-arcade/web-ui/features/wordbook/ProgressBoard.tsx";

import { type AccountRead, orFailed } from "../account/accountApi.ts";

/** What an opened row reads of its item. */
export type WordStats = WordbookDetail | "failed";

/** The Wordbook as sent to the browser: every item, and the row its address opens. */
export interface WordbookData {
  book: KindBook;
  boards: ProgressBoards;
  /** The open row's stats, so it is open in the first render; null for none, or an item the course hasn't got. */
  opened: { itemId: string; detail: WordStats } | null;
}

/** An item's stats of the player `read` reads as. The API leaves out what is locked for a free account; each answer, which the row doesn't show, stays here too. */
export async function readWordStats(
  read: AccountRead,
  packId: string,
  itemId: string,
): Promise<WordStats> {
  const detail = await orFailed(
    read(wordStatsAddress(packId, itemId), wordStatsFromJson),
  );

  return detail === "failed" ? detail : { ...detail, answers: [] };
}

/**
 * The Wordbook of the player `read` reads as, with the row of `open` opened.
 * It shows no answer time and no too-slow count, which are premium (#1435),
 * nor the Progress page's findings, so none leaves the Worker.
 */
export async function readWordbook(
  read: AccountRead,
  packId: string,
  open: string | null,
): Promise<WordbookData | "failed"> {
  const pack = await loadPack(packId);
  const item = open === null ? undefined : findItem(pack, open);
  const [answer, detail] = await Promise.all([
    orFailed(read(wordbookAddress(packId), appWordbookFromJson)),
    item && readWordStats(read, packId, item.id),
  ]);

  if (answer === "failed") {
    return answer;
  }

  const { book, boards } = answer;

  return {
    book: cutToKind(
      withoutTimes(book),
      "words",
      (itemId) => kindOfItem(findItem(pack, itemId)),
      "all",
    ),
    boards: { weeks: boards.weeks, due: boards.today?.due ?? [] },
    opened: item && detail ? { itemId: item.id, detail } : null,
  };
}
