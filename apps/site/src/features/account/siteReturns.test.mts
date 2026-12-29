/**
 * Unit tests for where signing in on the website comes back to.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { siteReturns } from "./siteReturns.ts";

const site = "https://site.example";

describe("siteReturns", () => {
  it("is the page the visitor is on, its query too, as a full address", () => {
    const page = `${site}/wordbook?topic=food&course=fr-en`;

    assert.deepEqual(siteReturns(new URL(`${page}#new`)), {
      provider: page,
      refused: page,
      confirmed: page,
      signedIn: page,
      reset: `${site}/?reset=1`,
    });
  });

  it("leaves out what an earlier sign-in added to the address", () => {
    assert.equal(
      siteReturns(
        new URL(`${site}/wordbook?error=access_denied&error_description=no`),
      ).provider,
      `${site}/wordbook`,
    );
  });

  it("is the landing page from the reset link's address, its code left out", () => {
    const returns = siteReturns(
      new URL(`${site}/?reset=1&token=secret`),
      "/wordbook?course=fr-en",
    );

    assert.equal(returns.signedIn, `${site}/wordbook?course=fr-en`);
    assert.ok(!JSON.stringify(returns).includes("secret"));
  });

  it("never leaves the website, whatever the address holds", () => {
    for (const path of [
      "//evil.example/",
      "/.//evil.example",
      "/\\evil.example",
      "/wordbook?callbackURL=https://evil.example",
      "/@evil.example",
    ]) {
      for (const back of Object.values(
        siteReturns(new URL(`${site}${path}`)),
      )) {
        assert.equal(new URL(back).origin, site, path);
      }
    }
  });
});
