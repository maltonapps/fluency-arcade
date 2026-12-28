/**
 * Unit tests for how the API's app finds a route and answers when it has
 * none (#1520). No database: every request here is a guest's or refused
 * before one is asked. What the routes answer is `tests/`.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";

import { getAuth } from "@fluency-arcade/server/auth";

import { app } from "./app.ts";

delete process.env.DATABASE_URL;

const NO_STORE = "private, no-store";

/** Today's site's route files, by the address each answers. */
const SITE_ROUTES = join(import.meta.dirname, "../../web/src/app/api");

describe("the API's addresses", () => {
  it("are every one today's site has, and no other", () => {
    const today = readdirSync(SITE_ROUTES, {
      recursive: true,
      encoding: "utf8",
    })
      .filter((file) => file.endsWith("route.ts"))
      .map((file) => `/api/${file.replace(/\/route\.ts$/, "")}`)
      .map((path) =>
        path.replace("[...all]", "*").replace(/\[(\w+)\]/g, ":$1"),
      );
    const here = app.routes
      .filter((route) => route.method !== "ALL")
      .map((route) => route.path);

    assert.ok(today.length > 0);
    assert.deepEqual([...new Set(here)].sort(), today.sort());
  });
});

describe("a request the API has no answer for", () => {
  for (const path of ["/api/nope", "/api/packs/ko-en", "/api", "/", "/learn"]) {
    it(`is an empty 404 at ${path}`, async () => {
      const response = await app.request(path);

      assert.equal(response.status, 404);
      assert.equal(await response.text(), "");
      assert.equal(response.headers.get("cache-control"), NO_STORE);
    });
  }

  for (const [method, path, allow] of [
    ["DELETE", "/api/duels", "GET, HEAD, POST"],
    ["POST", "/api/packs/ko-en/wordbook", "GET, HEAD"],
    ["GET", "/api/account/username", "POST"],
    ["PUT", "/api/auth/get-session", "GET, HEAD, POST"],
  ] as const) {
    it(`is an empty 405 for ${method} ${path}`, async () => {
      const response = await app.request(path, { method });

      assert.equal(response.status, 405);
      assert.equal(await response.text(), "");
      assert.equal(response.headers.get("allow"), allow);
      assert.equal(response.headers.get("cache-control"), NO_STORE);
    });
  }
});

describe("an answer", () => {
  it("is never kept by a cache, even one that says nothing about it", async () => {
    const response = await app.request("/api/auth/get-session");

    assert.equal(response.status, 503);
    assert.equal(response.headers.get("cache-control"), NO_STORE);
  });

  it("is an empty 500 when the route throws", async (t) => {
    const logged = t.mock.method(console, "error", () => {});
    const response = await app.request("/api/duels");

    assert.equal(response.status, 500);
    assert.equal(await response.text(), "");
    assert.equal(response.headers.get("cache-control"), NO_STORE);
    assert.equal(logged.mock.callCount(), 1);
  });
});

describe("sign-in's limit on repeated tries", () => {
  it("counts by the address Cloudflare names", () => {
    process.env.DATABASE_URL = "postgresql://nobody@db.invalid/none";

    assert.deepEqual(getAuth().options.advanced, {
      ipAddress: { ipAddressHeaders: ["cf-connecting-ip"] },
    });
  });
});
