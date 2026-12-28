import { utcDay } from "@fluency-arcade/core/features/daily/daily";
import { useEffect } from "react";

import { useClock } from "@/lib/useClock";

/**
 * Whether a status read for one UTC day is out of date: a new day started
 * while the hub was open. It is then read again (`refetch`). The day is the
 * server's, its clock `ahead` of the phone's.
 */
export function useDayOver(
  read: { status: { day: string }; ahead: number } | undefined,
  refetch: () => unknown,
): boolean {
  const deviceNow = useClock();
  const over =
    read !== undefined &&
    read.status.day !== utcDay(new Date(deviceNow + read.ahead));

  useEffect(() => {
    if (over) {
      void refetch();
    }
  }, [over, refetch]);

  return over;
}
