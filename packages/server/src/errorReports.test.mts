/**
 * Unit tests for naming the account in error reports.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { it } from "node:test";

import { nameInErrorReports, type setUpErrorReports } from "./errorReports.ts";

it("names the account to the app's reporter, from another copy of the module too", async () => {
  // Next.js bundles the start-up file and each route apart, so each has its own copy.
  const start = new URL("./errorReports.ts?start", import.meta.url).href;
  const copy = (await import(start)) as {
    setUpErrorReports: typeof setUpErrorReports;
  };
  const named: (string | null)[] = [];

  nameInErrorReports("before any set-up");
  copy.setUpErrorReports((id) => {
    named.push(id);
  });
  nameInErrorReports("u1");
  nameInErrorReports(null);

  assert.deepEqual(named, ["u1", null]);
});
