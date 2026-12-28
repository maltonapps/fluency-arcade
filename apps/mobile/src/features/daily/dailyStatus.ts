import {
  clockAhead,
  type DailyStatus,
  isDailyStatus,
} from "@fluency-arcade/core/features/daily/daily";
import { dailyAddress } from "@fluency-arcade/core/lib/apiAddresses";
import { queryOptions } from "@tanstack/react-query";

import { api } from "@/features/account/api";
import { readSignal } from "@/features/account/readLimit";

/** A daily status as read, with how far the server's clock was ahead of the device's (ms): the day changes by the server's. */
export type DailyRead = { status: DailyStatus; ahead: number };

/**
 * Where the account stands today in the pack's daily challenge:
 * the day's set to play, its streak and whether today's is done. Read again
 * whenever a screen asks, so a daily played on the web shows here; a daily
 * run recorded here reads it again too. The daily challenge waits for it, so
 * it has a time limit (`readSignal`).
 */
export const dailyQuery = (packId: string) =>
  queryOptions({
    queryKey: ["daily", packId],
    queryFn: async (context): Promise<DailyRead> => {
      const response = await api(dailyAddress(packId), {
        signal: readSignal(context),
      });
      const body: unknown = await response.json();

      if (!isDailyStatus(body)) {
        throw new Error("Not a daily status");
      }

      return {
        status: body,
        ahead: clockAhead(response.headers.get("Date"), Date.now()),
      };
    },
  });
