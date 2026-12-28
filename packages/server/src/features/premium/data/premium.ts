import { PREMIUM_ON_SALE } from "@fluency-arcade/core/config/premium";
import { eq } from "drizzle-orm";

import { isProductionSite } from "../../../config/deployment.ts";
import { getDb } from "../../../db.ts";
import { premium } from "../../../schema.ts";
import { premiumReader, premiumShows } from "../premiumOf.ts";

/** Whether premium shows here: a build's one answer, the same for every player (ADR 0040). */
export const premiumOnSale = () =>
  premiumShows(PREMIUM_ON_SALE, isProductionSite());

/**
 * Whether premium shows and the account has it: every read of premium asks
 * this (ADR 0040), with the id from the session. Read fresh each time, so a
 * refund stops it at once.
 */
export const readPremium = premiumReader({
  onSale: premiumOnSale,
  readRow: async (userId) => {
    const rows = await getDb()
      .select()
      .from(premium)
      .where(eq(premium.userId, userId));

    return rows.at(0) ?? null;
  },
});
