import { utcDay } from "@fluency-arcade/core/features/daily/daily";
import {
  type DailyItem,
  dailyItems,
} from "@fluency-arcade/core/features/daily/dailySet";
import {
  knownPackId,
  PACK_COOKIE,
} from "@fluency-arcade/core/features/language/packCookie";
import { listPacks, loadPack } from "@fluency-arcade/core/packs/index";
import { cacheLife } from "next/cache";
import { cookies } from "next/headers";

import "server-only";

/**
 * The pack the `wd-pack` cookie names; null when the player hasn't picked a
 * language in this browser yet (or the cookie names a pack that is gone). A
 * request read, so it sits behind a page's `<Suspense>`.
 */
export async function readChosenPack(): Promise<string | null> {
  const value = (await cookies()).get(PACK_COOKIE)?.value;

  return knownPackId(
    value,
    listPacks().map((p) => p.id),
  );
}

/** The pack's daily set on this UTC day; the same for every player, so cached by pack and day. */
export async function loadDailySet(
  packId: string,
  day: string,
): Promise<DailyItem[]> {
  "use cache";

  return dailyItems(await loadPack(packId), day);
}

/** Whether the pack has a daily set on this UTC day. */
export async function hasDailySet(packId: string, day: string) {
  return (await loadDailySet(packId, day)).length > 0;
}

/**
 * Today's UTC day, the same for every player. Cached for minutes rather than
 * read per request, so the hub's prefetch can include its daily card: just
 * after midnight it may say yesterday for a few minutes.
 */
// eslint-disable-next-line @typescript-eslint/require-await -- "use cache" needs an async function.
export async function currentUtcDay(): Promise<string> {
  "use cache";
  cacheLife("minutes");

  return utcDay(new Date());
}
