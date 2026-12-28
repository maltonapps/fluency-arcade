/**
 * An error report names its route by this site's own words (ADR 0020), so
 * the list has every folder that is part of an address.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

import { OURS } from "./serverReports.ts";

test("the address words are the app's folders", () => {
  const folders = readdirSync(join(import.meta.dirname, "../app"), {
    recursive: true,
    withFileTypes: true,
  })
    .filter((entry) => entry.isDirectory() && /^[a-z]/.test(entry.name))
    .map(({ name }) => name);

  assert.deepEqual([...OURS.addressWords], [...new Set(folders)].sort());
});
