import { randomUUID } from "node:crypto";

import { lessonsAddress } from "@fluency-arcade/core/lib/apiAddresses";
import * as schema from "@fluency-arcade/server/schema";
import type { APIRequestContext } from "@playwright/test";
import { expect } from "@playwright/test";
import { eq } from "drizzle-orm";

import { signInNewPlayer, test, testDb } from "./fixtures/signedIn";

// What a client without the website's pages does with an account (#1519), asked of the API itself: no screen, so once, on desktop.
test.skip(({ isMobile }) => isMobile, "no screen");

const LESSONS = lessonsAddress("ko-en");

const lessonsOf = async (request: APIRequestContext): Promise<unknown> =>
  (await request.get(LESSONS)).json();

test("done lessons are added to their own account only, and twice changes nothing", async ({
  page,
  signedIn,
  browser,
  baseURL,
}) => {
  const own = { account: signedIn.id, done: { food: [1, 2] } };
  const other = await browser.newContext({ baseURL });

  await signInNewPlayer(other, baseURL ?? "");

  for (const data of [own, own]) {
    expect((await page.request.post(LESSONS, { data })).status()).toBe(204);
  }

  expect((await other.request.post(LESSONS, { data: own })).status()).toBe(409);
  expect(await lessonsOf(page.request)).toEqual({ done: { food: [1, 2] } });
  expect(await lessonsOf(other.request)).toEqual({ done: {} });

  await other.close();
});

/** The account's sign-in methods, email and Google, as Better Auth's rows. */
async function addMethods(userId: string) {
  const rows = (["google", "credential"] as const).map((providerId) => ({
    id: randomUUID(),
    accountId: randomUUID(),
    providerId,
    userId,
  }));

  await testDb.insert(schema.account).values(rows);

  return rows.map((r) => r.id);
}

test("a sign-in method is removed by its own account, but not the last one or from a session over a day old", async ({
  page,
  signedIn,
  browser,
  baseURL,
}) => {
  const origin = baseURL ?? "";
  const other = await browser.newContext({ baseURL });
  const stale = await signInNewPlayer(other, origin);
  const [google, email] = await addMethods(signedIn.id);
  const [staleGoogle] = await addMethods(stale.id);

  /** Better Auth's answer: its error code, or null once removed. */
  const remove = async (
    request: APIRequestContext,
    accountId: string | undefined,
  ) => {
    const response = await request.post("/api/auth/unlink-account", {
      data: { accountId },
      headers: { origin },
    });
    const body = (await response.json()) as { code?: string };

    return body.code ?? null;
  };

  await testDb
    .update(schema.session)
    .set({ createdAt: new Date(Date.now() - 25 * 60 * 60 * 1000) })
    .where(eq(schema.session.userId, stale.id));

  expect(await remove(page.request, staleGoogle)).toBe("ACCOUNT_NOT_FOUND");
  expect(await remove(other.request, staleGoogle)).toBe("SESSION_NOT_FRESH");
  expect(await remove(page.request, google)).toBeNull();
  expect(await remove(page.request, email)).toBe(
    "FAILED_TO_UNLINK_LAST_ACCOUNT",
  );
  expect(
    await testDb.$count(schema.account, eq(schema.account.userId, stale.id)),
  ).toBe(2);

  await other.close();
});
