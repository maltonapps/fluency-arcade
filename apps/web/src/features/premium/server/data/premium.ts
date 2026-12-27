import { eq } from "drizzle-orm";

import { PREMIUM_ON_SALE } from "@/config/premium";
import { isProductionSite } from "@/config/site";
import { getDb } from "@/server/db";
import { premium } from "@/server/schema";

import { premiumReader, premiumShows } from "../premiumOf";

import "server-only";

/**
 * Whether premium shows and the account has it: every read of premium asks
 * this (ADR 0040), with the id from the session. Read fresh each time, so a
 * refund stops it at once.
 */
export const readPremium = premiumReader({
  onSale: () => premiumShows(PREMIUM_ON_SALE, isProductionSite()),
  readRow: async (userId) => {
    const rows = await getDb()
      .select()
      .from(premium)
      .where(eq(premium.userId, userId));

    return rows.at(0) ?? null;
  },
});
