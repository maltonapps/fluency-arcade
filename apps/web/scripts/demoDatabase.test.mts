import assert from "node:assert/strict";
import { test } from "node:test";

import { takesDemoAccount } from "./demoDatabase.mts";

test("the demo account goes in the local development database", () => {
  assert.equal(takesDemoAccount("db.localtest.me:5433"), true);
});

test("the demo account goes in the Neon dev database, direct or pooled", () => {
  assert.equal(
    takesDemoAccount("ep-solitary-river-bjkvvvl2.c-3.eu-west-2.aws.neon.tech"),
    true,
  );
  assert.equal(
    takesDemoAccount(
      "ep-solitary-river-bjkvvvl2-pooler.c-3.eu-west-2.aws.neon.tech",
    ),
    true,
  );
});

test("any other Neon database is refused", () => {
  assert.equal(
    takesDemoAccount("ep-cool-name-123.eu-central-1.aws.neon.tech"),
    false,
  );
  assert.equal(
    takesDemoAccount("ep-solitary-river-bjkvvvl2x.eu-west-2.aws.neon.tech"),
    false,
  );
});

test("the browser tests' database and other local ones are refused", () => {
  assert.equal(takesDemoAccount("db.localtest.me:5432"), false);
  assert.equal(takesDemoAccount("localhost:5433"), false);
});
