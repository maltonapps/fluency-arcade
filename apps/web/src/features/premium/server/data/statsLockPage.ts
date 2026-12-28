import { premiumOnSale } from "@fluency-arcade/server/features/premium/data/premium";
import { readStatsLock } from "@fluency-arcade/server/features/premium/data/statsLock";
import { connection } from "next/server";

import { getCurrentUser } from "@/server/data/user";

import "server-only";

/**
 * `readStatsLock` for the signed-in account, for a page. Premium is read by
 * the clock and never cached (ADR 0040), so while it is on sale an account's
 * page waits for a real visit: a prefetch stops at the skeleton.
 */
export async function loadStatsLock(packId: string) {
  if (!premiumOnSale()) {
    return false;
  }

  const user = await getCurrentUser();

  if (!user) {
    return false;
  }

  await connection();

  return readStatsLock(user.id, packId);
}
