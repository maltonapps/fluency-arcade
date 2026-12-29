/**
 * Unit tests for Better Auth's own changes to an account when the database
 * fails as the server asks who is signed in (#1566): a change that names its
 * account is refused there and then, never tried on a second answer.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { beforeEach, it, mock } from "node:test";

import { playedAsHeaders } from "@fluency-arcade/core/lib/playedAsHeader";
import { getCookies } from "better-auth/cookies";
import { makeSignature } from "better-auth/crypto";

import { getAuth } from "./auth.ts";

const ORIGIN = "https://www.example.com";
const SECRET = "a placeholder for the unit tests";

process.env.DATABASE_URL = "postgresql://nobody@db.invalid/none";
process.env.BETTER_AUTH_SECRET = SECRET;
process.env.BETTER_AUTH_URL = ORIGIN;

/** How often the database was asked: it never answers. */
let asked = 0;

mock.method(globalThis, "fetch", () => {
  asked += 1;

  return Promise.reject(new Error("the database is away"));
});

// Better Auth reports each failed read.
mock.method(console, "error", () => {});

beforeEach(() => {
  asked = 0;
});

for (const [path, body] of [
  ["/delete-user", {}],
  ["/link-social", { provider: "google" }],
  ["/unlink-account", { accountId: "a row" }],
] as const) {
  it(`${path} is refused once who is signed in can't be read`, async () => {
    const { name } = getCookies({ baseURL: ORIGIN }).sessionToken;
    const signed = `a-token.${await makeSignature("a-token", SECRET)}`;

    const { status } = await getAuth().handler(
      new Request(`${ORIGIN}/api/auth${path}`, {
        method: "POST",
        headers: {
          origin: ORIGIN,
          "content-type": "application/json",
          cookie: `${name}=${encodeURIComponent(signed)}`,
          ...playedAsHeaders("ana"),
        },
        body: JSON.stringify(body),
      }),
    );

    assert.equal(status, 401);
    assert.equal(asked, 1);
  });
}
