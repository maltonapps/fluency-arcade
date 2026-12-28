/**
 * Each website's library list is bundled (`libraryCredits.json`), not read
 * when the page is built or asked for: these check it still matches the
 * apps' `package.json` files.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";

import { libraryCredits, listFile, LISTS } from "./libraryCredits.mts";

const names = (list: keyof typeof LISTS) =>
  libraryCredits(LISTS[list]).map((c) => c.name);

describe("the library credits", () => {
  it("matches the packages of every app in a site's list", () => {
    for (const [site, packages] of Object.entries(LISTS)) {
      assert.deepEqual(
        JSON.parse(readFileSync(listFile(site), "utf8")),
        libraryCredits(packages),
        `${site}'s library credits are stale: run pnpm credits:libraries`,
      );
    }
  });

  it("lists today's site's own runtime libraries, and no dev tool", () => {
    const today = names("apps/web");

    assert.ok(today.includes("next") && today.includes("jszip"));
    assert.ok(!today.includes("typescript"));
  });

  it("lists on the new website what it, the shared packages and the game app run", () => {
    const site = names("apps/site");

    for (const name of ["react-router", "ts-fsrs", "expo-router"]) {
      assert.ok(site.includes(name), name);
    }

    assert.ok(!site.includes("next") && !site.includes("vite"));
  });

  it("names a library two apps share once, in order, and none of our own packages", () => {
    for (const packages of Object.values(LISTS)) {
      const listed = libraryCredits(packages).map((c) => c.name);

      assert.deepEqual(listed, [...new Set(listed)].sort());
      assert.ok(!listed.some((name) => name.startsWith("@fluency-arcade/")));
    }
  });
});
