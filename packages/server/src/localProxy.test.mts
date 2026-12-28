import assert from "node:assert/strict";
import { test } from "node:test";

import {
  DEV_DATABASE_URL,
  localProxyEndpoint,
  TEST_DATABASE_URL,
} from "./localProxy.ts";

test("the E2E test database is reached through Neon's local HTTP proxy", () => {
  assert.equal(
    localProxyEndpoint(TEST_DATABASE_URL),
    "http://db.localtest.me:4444/sql",
  );
});

test("the development database has its own proxy, beside the browser tests'", () => {
  assert.equal(
    localProxyEndpoint(DEV_DATABASE_URL),
    "http://db.localtest.me:4445/sql",
  );
});

test("a local URL without a port means Postgres's own, the browser tests' database", () => {
  assert.equal(
    localProxyEndpoint("postgresql://postgres:postgres@db.localtest.me/main"),
    "http://db.localtest.me:4444/sql",
  );
});

test("a local port with no database behind it reaches neither local proxy", () => {
  assert.equal(
    localProxyEndpoint(
      "postgresql://postgres:postgres@db.localtest.me:5999/main",
    ),
    null,
  );
});

test("a Neon database keeps Neon's own endpoint", () => {
  assert.equal(
    localProxyEndpoint(
      "postgresql://user:pw@ep-cool-name-123.eu-central-1.aws.neon.tech/neondb?sslmode=require",
    ),
    null,
  );
});

test("a URL that isn't one keeps Neon's own endpoint", () => {
  assert.equal(localProxyEndpoint("not a url"), null);
});
