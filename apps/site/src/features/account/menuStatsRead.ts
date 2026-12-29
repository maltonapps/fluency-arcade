import { isDailyStatus } from "@fluency-arcade/core/features/daily/daily";
import { appWordbookFromJson } from "@fluency-arcade/core/features/wordbook/wordbookJson";
import {
  dailyAddress,
  wordbookAddress,
} from "@fluency-arcade/core/lib/apiAddresses";

import type { MenuStats } from "@fluency-arcade/web-ui/features/account/AccountMenu.tsx";

import { type AccountRead, orFailed } from "./accountApi.ts";

/** The account menu's figures in a course, of the player `read` reads as. One that fails is left out of its row. */
export async function readMenuStats(
  read: AccountRead,
  packId: string,
): Promise<MenuStats> {
  const [wordbook, daily] = await Promise.all([
    orFailed(read(wordbookAddress(packId), appWordbookFromJson)),
    orFailed(
      read(dailyAddress(packId), (json) => (isDailyStatus(json) ? json : null)),
    ),
  ]);

  return {
    missedCount: wordbook === "failed" ? null : wordbook.missed,
    daily: daily === "failed" ? null : daily,
  };
}
