import { randomBytes, randomUUID } from "node:crypto";

import {
  routeToLocalProxy,
  TEST_DATABASE_URL,
} from "@fluency-arcade/server/localProxy";
import * as schema from "@fluency-arcade/server/schema";
import { neon } from "@neondatabase/serverless";
import { loadEnvConfig } from "@next/env";
import type { BrowserContext, Page } from "@playwright/test";
import { getCookies } from "better-auth/cookies";
import { hashPassword, makeSignature } from "better-auth/crypto";
import { drizzle } from "drizzle-orm/neon-http";

import { test as guest } from "./guest";
import { t } from "./text";

/** A test player's account, made straight in the test database, and the token of the session the browser holds. */
export type TestPlayer = { id: string; name: string; token: string };

export const PLAYER_NAME = "Test Player";

/**
 * The top bar's account button. The loaded hub has it and its loading state
 * doesn't: wait for it before tapping a hub card, as a card tapped while the
 * loaded hub replaces its loading state is lost (#1272).
 */
export const accountChip = (page: Page) =>
  page.getByRole("button", {
    name: t("account.accountAria", { name: PLAYER_NAME }),
  });

const DAY_MS = 24 * 60 * 60 * 1000;

// The secret the app signs cookies with: CI sets it, a local run reads it from the env files as `next start` does.
loadEnvConfig(process.cwd());

/** The secret the app signs sessions and confirm links with. */
export function secret() {
  const value = process.env.BETTER_AUTH_SECRET;

  if (!value) {
    throw new Error(
      "BETTER_AUTH_SECRET isn't set, so no session can be signed.",
    );
  }

  return value;
}

routeToLocalProxy(TEST_DATABASE_URL);

/** The throwaway test database (ADR 0021), the one the app under test uses. */
export const testDb = drizzle(neon(TEST_DATABASE_URL), { schema });

/** A new session for the player, as signing in makes one; returns its token. */
export async function newSession(userId: string) {
  const token = randomBytes(24).toString("base64url");

  await testDb.insert(schema.session).values({
    id: randomUUID(),
    token,
    userId,
    expiresAt: new Date(Date.now() + DAY_MS),
  });

  return token;
}

/**
 * Gives the browser a session's cookie, signed and named the way Better Auth
 * signs and names it, so the app reads the browser as signed in without
 * reaching a provider.
 */
export async function signIn(
  context: BrowserContext,
  baseURL: string,
  token: string,
) {
  const { name } = getCookies({ baseURL }).sessionToken;
  const value = `${token}.${await makeSignature(token, secret())}`;

  await context.addCookies([
    { name, value: encodeURIComponent(value), url: baseURL, httpOnly: true },
  ]);
}

/** A fresh account with a password, to sign in with on the page: made straight in the test database, its email confirmed. */
export async function newPasswordPlayer() {
  const id = randomUUID();
  const email = `${id}@e2e.invalid`;
  const password = "first-pass-1";

  await testDb
    .insert(schema.user)
    .values({ id, name: PLAYER_NAME, email, emailVerified: true });
  await testDb.insert(schema.account).values({
    id: randomUUID(),
    accountId: id,
    providerId: "credential",
    userId: id,
    password: await hashPassword(password),
  });

  return { email, password };
}

/** A fresh test player, made straight in the test database, and `context` signed in as them. */
export async function signInNewPlayer(
  context: BrowserContext,
  baseURL: string,
): Promise<TestPlayer> {
  const id = randomUUID();

  await testDb.insert(schema.user).values({
    id,
    name: PLAYER_NAME,
    email: `${id}@e2e.invalid`,
    emailVerified: true,
  });

  const token = await newSession(id);

  await signIn(context, baseURL, token);

  return { id, name: PLAYER_NAME, token };
}

/** Gives the account two sign-in methods, Google and email, so either can be unlinked; their rows' ids. */
export async function addMethods(userId: string) {
  const rows = (["google", "credential"] as const).map((providerId) => ({
    id: randomUUID(),
    accountId: randomUUID(),
    providerId,
    userId,
  }));

  await testDb.insert(schema.account).values(rows);

  return rows.map((r) => r.id);
}

/**
 * A guest's setup (the pack picked, speech faked, the clock installed), then
 * a fresh test player, one per test so no test sees another's progress, and
 * the browser signed in as them.
 */
export const test = guest.extend<{ signedIn: TestPlayer }>({
  signedIn: [
    async ({ context, baseURL }, use) => {
      await use(await signInNewPlayer(context, baseURL ?? ""));
    },
    { auto: true },
  ],
});
