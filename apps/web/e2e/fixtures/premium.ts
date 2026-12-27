import * as schema from "../../src/server/schema";
import { testDb } from "./signedIn";

const DAY_MS = 24 * 60 * 60 * 1000;

export type PremiumRow = typeof schema.premium.$inferInsert;

/** Gives the account a premium row: a yearly plan bought on the website, renewing in 90 days, unless `row` says otherwise. */
export async function givePremium(
  userId: string,
  row: Partial<PremiumRow> = {},
) {
  const until = new Date(Date.now() + 90 * DAY_MS);

  await testDb.insert(schema.premium).values({
    userId,
    active: true,
    until,
    plan: "yearly",
    store: "web",
    renews: true,
    trial: "used",
    heardAt: new Date(),
    ...row,
  });

  return row.until ?? until;
}
