/**
 * Unit tests for sign-in on Cloudflare: its setup (#1520), and which of
 * Cloudflare's rate limits each address is counted against (#1521).
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { beforeEach, describe, it } from "node:test";

import { getAuth } from "@fluency-arcade/server/auth";

import { setUpSignIn } from "./signIn.ts";

/** What each limit was asked to count. */
const counted: string[] = [];
let full = false;

const limiter = (name: string) => ({
  limit: ({ key }: { key: string }) => {
    counted.push(`${name} ${key}`);

    return Promise.resolve({ success: !full });
  },
});

process.env.DATABASE_URL = "postgresql://nobody@db.invalid/none";
process.env.BETTER_AUTH_SECRET = "a placeholder for the unit tests";
process.env.BETTER_AUTH_URL = "https://api.example";

setUpSignIn({
  limits: {
    LIMIT_3_IN_10S: limiter("3 in 10s"),
    LIMIT_3_IN_60S: limiter("3 in 60s"),
    LIMIT_100_IN_10S: limiter("100 in 10s"),
  },
  afterAnswer: () => {},
});

const ask = (path: string, address: string, method = "POST") =>
  getAuth().handler(
    new Request(`https://api.example/api/auth${path}`, {
      method,
      headers: {
        "cf-connecting-ip": address,
        origin: "https://api.example",
        "content-type": "application/json",
      },
      ...(method === "POST" && { body: "{}" }),
    }),
  );

beforeEach(() => {
  counted.length = 0;
  full = false;
});

describe("sign-in's setup", () => {
  it("names its secret and its limits itself, whatever NODE_ENV says", () => {
    const { secret, rateLimit, onAPIError, advanced } = getAuth().options;

    assert.equal(secret, "a placeholder for the unit tests");
    assert.equal(rateLimit?.enabled, true);
    assert.deepEqual(onAPIError, { errorURL: "/" });
    assert.deepEqual(advanced.ipAddress, {
      ipAddressHeaders: ["cf-connecting-ip"],
    });
  });
});

describe("requests from one visitor", () => {
  // Every kind of limit in Better Auth's rate limiter (`getDefaultSpecialRules`), and its limit for the rest.
  for (const [path, limit] of [
    ["/sign-in/email", "3 in 10s"],
    ["/sign-in/social", "3 in 10s"],
    ["/sign-up/email", "3 in 10s"],
    ["/change-password", "3 in 10s"],
    ["/change-email", "3 in 10s"],
    ["/request-password-reset", "3 in 60s"],
    ["/send-verification-email", "3 in 60s"],
    ["/reset-password", "100 in 10s"],
    ["/sign-out", "100 in 10s"],
  ] as const) {
    it(`to ${path} are counted against ${limit}`, async () => {
      full = true;

      const response = await ask(path, "203.0.113.7");

      assert.deepEqual(counted, [`${limit} 203.0.113.7|${path}`]);
      assert.equal(response.status, 429);
    });
  }

  it("to read the session are counted against 100 in 10s", async () => {
    assert.equal((await ask("/get-session", "203.0.113.7", "GET")).status, 200);
    assert.deepEqual(counted, ["100 in 10s 203.0.113.7|/get-session"]);
  });

  it("say when to try again once the limit is reached", async () => {
    full = true;

    const response = await ask("/request-password-reset", "203.0.113.7");

    assert.equal(response.headers.get("x-retry-after"), "60");
  });
});
