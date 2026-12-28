import * as schema from "@fluency-arcade/server/schema";

import { test as signedIn, testDb } from "./signedIn";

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

/** `signedIn`'s test, its player with premium: for the stats a free account sees locked (#1435). */
export const test = signedIn.extend<{ premium: undefined }>({
  premium: [
    async ({ signedIn: player }, use) => {
      await givePremium(player.id);
      await use(undefined);
    },
    { auto: true },
  ],
});
