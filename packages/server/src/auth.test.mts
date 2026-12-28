/**
 * Unit tests for one sign-in across our sites (#1521): the session's cookies
 * with a parent domain set and without.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { it } from "node:test";

import type { getAuth } from "./auth.ts";

process.env.DATABASE_URL = "postgresql://nobody@db.invalid/none";
process.env.BETTER_AUTH_SECRET = "a placeholder for the unit tests";
process.env.BETTER_AUTH_URL = "https://www.example.com";

/** The session's cookies as a server started with `domain` sets them. */
async function cookiesWith(domain: string) {
  process.env.AUTH_COOKIE_DOMAIN = domain;

  // Its own copy of the module, as Better Auth is made once in each.
  const copy = (await import(
    new URL(`./auth.ts?domain=${domain}`, import.meta.url).href
  )) as { getAuth: typeof getAuth };
  const { sessionToken, sessionData } = (await copy.getAuth().$context)
    .authCookies;

  return [sessionToken, sessionData].map(({ name, attributes }) => ({
    name,
    domain: attributes.domain,
  }));
}

it("without a parent domain the session's cookies are one address's own, as before", async () => {
  assert.deepEqual(await cookiesWith(""), [
    { name: "__Secure-better-auth.session_token", domain: undefined },
    { name: "__Secure-better-auth.session_data", domain: undefined },
  ]);
});

it("with one they cover it, under names no older cookie has", async () => {
  assert.deepEqual(await cookiesWith("example.com"), [
    {
      name: "__Secure-better-auth.session_token_shared",
      domain: "example.com",
    },
    {
      name: "__Secure-better-auth.session_data_shared",
      domain: "example.com",
    },
  ]);
});
