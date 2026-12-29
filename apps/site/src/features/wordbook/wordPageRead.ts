import { wordStatsFromJson } from "@fluency-arcade/core/features/wordbook/wordbookJson";
import { wordStatsAddress } from "@fluency-arcade/core/lib/apiAddresses";

import type { WordPageStats } from "@fluency-arcade/web-ui/features/wordbook/wordStatsSite.ts";

import {
  type AccountRead,
  ApiRefusal,
  orFailed,
} from "../account/accountApi.ts";

/** The API's 404 for a word as an answer: "unknown". */
async function orUnknown<T>(read: Promise<T>): Promise<T | "unknown"> {
  try {
    return await read;
  } catch (error) {
    if (error instanceof ApiRefusal && error.status === 404) {
      return "unknown";
    }

    throw error;
  }
}

/**
 * The word stats page (#647) of the player `read` reads as: the item's whole
 * round log, which the page cuts to its range and games. "unknown" for an
 * item the course hasn't got, or one the player never answered or only typed
 * in Typing race (which has no label, so the Wordbook leaves it out);
 * "locked" for a free account, whose page is premium (#1435).
 */
export async function readWordPage(
  read: AccountRead,
  packId: string,
  itemId: string,
): Promise<WordPageStats | "unknown" | "locked" | "failed"> {
  const stats = await orFailed(
    orUnknown(read(wordStatsAddress(packId, itemId), wordStatsFromJson)),
  );

  if (typeof stats === "string") {
    return stats;
  }

  const { label, right, total, answers, lanes, locked } = stats;

  if (!label) {
    return "unknown";
  }

  if (locked) {
    return "locked";
  }

  const last = answers.at(0);

  return last
    ? { rounds: answers, right, total, label, lastAt: last.at, at: lanes.at }
    : "unknown";
}
