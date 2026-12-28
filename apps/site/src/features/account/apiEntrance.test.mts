/**
 * Unit tests for reading the API by the website's own way in (#1521).
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { afterEach, describe, it, mock } from "node:test";

import { accountApi } from "./accountApi.ts";
import { setUpApiEntrance } from "./apiEntrance.ts";

const outside = mock.method(globalThis, "fetch", () =>
  Promise.resolve(Response.json({})),
);

afterEach(() => {
  setUpApiEntrance(undefined);
  outside.mock.resetCalls();
});

/** What the API gets when a page asks for `/api/x?a=1` with no `API_URL`, for a visitor with `headers`. */
async function askedFor(headers: Record<string, string>) {
  const asked: { address: string; headers: Record<string, string> }[] = [];

  setUpApiEntrance({
    fetch: (address, init) => {
      asked.push({
        address,
        headers: Object.fromEntries(new Headers(init.headers)),
      });

      return Promise.resolve(Response.json({}));
    },
  });

  await accountApi(new Request("https://site.example/", { headers }), "")(
    "/api/x?a=1",
    () => true,
  );

  return asked;
}

describe("a read with no API_URL", () => {
  it("goes by the website's own way in, with the visitor's address and session", async () => {
    assert.deepEqual(
      await askedFor({
        "cf-connecting-ip": "203.0.113.7",
        "x-visitor-address": "198.51.100.1",
        "x-private": "stays here",
        cookie: "better-auth.session_token_shared=a; other=b",
      }),
      [
        {
          address: "https://api.internal/api/x?a=1",
          headers: {
            accept: "application/json",
            cookie: "better-auth.session_token_shared=a",
            "x-visitor-address": "203.0.113.7",
          },
        },
      ],
    );
    assert.equal(outside.mock.callCount(), 0);
  });

  it("fails for a visitor with no address, as all of them would share one limit", async () => {
    await assert.rejects(askedFor({ cookie: "a=b" }), /no address/);
  });

  it("fails with no way in, and asks no one else", async () => {
    const read = accountApi(
      new Request("https://site.example/", {
        headers: { "cf-connecting-ip": "203.0.113.7" },
      }),
      "",
    );

    await assert.rejects(
      read("/api/x", () => true),
      /no API binding/,
    );
    assert.equal(outside.mock.callCount(), 0);
  });
});
