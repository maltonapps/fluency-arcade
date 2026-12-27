import type {
  Premium,
  PremiumPlan,
} from "@fluency-arcade/core/features/premium/premium";

import type { premium } from "../../../server/schema";

/** An account's row in the premium table. */
export type PremiumRow = typeof premium.$inferSelect;

/** Whether premium shows: everywhere once it is on sale, and before that anywhere but the live site. */
export const premiumShows = (onSale: boolean, liveSite: boolean) =>
  onSale || !liveSite;

/**
 * Whether a row gives premium at `now`: while its subscription or free trial
 * has not run out. A cancelled one keeps its end date, so it counts until
 * then; a refunded one is no longer active and stops at once.
 */
const hasPremium = (row: PremiumRow, now: Date) =>
  row.active && row.until > now;

/** What a player is told of their plan, field by field, so nothing else the row keeps goes out. */
const planOf = (row: PremiumRow): PremiumPlan => ({
  period: row.plan,
  until: row.until.toISOString(),
  store: row.store,
  renews: row.renews,
});

/**
 * The one answer to "does this account have premium?" (ADR 0040), and
 * on which plan, for an
 * account's id from the session or null for a guest, who never has it. The
 * switch and the table's read are passed in so it can be tested without a
 * database (`readPremium` passes the real ones).
 */
export function premiumReader(deps: {
  onSale: () => boolean;
  readRow: (userId: string) => Promise<PremiumRow | null>;
}) {
  return async function readPremium(
    userId: string | null,
    now = new Date(),
  ): Promise<Premium> {
    const onSale = deps.onSale();

    if (!onSale || userId === null) {
      return { onSale, premium: false };
    }

    const row = await deps.readRow(userId);

    // A trial that is running, cancelled or not, is the account's one trial.
    const trialUsed = row !== null && row.trial !== "unused";

    return row !== null && hasPremium(row, now)
      ? { onSale, premium: true, trialUsed, plan: planOf(row) }
      : { onSale, premium: false, trialUsed };
  };
}
