/**
 * Unit tests for where the premium screen's BACK goes: the page its link
 * named, and never off the site.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { premiumBack, premiumHref } from "./premiumBack.ts";

/** Where BACK goes from the screen a link on `page` opens. */
const roundTrip = (page: string) =>
  premiumBack(new URL(premiumHref(page), "http://x").searchParams.get("from"));

describe("premiumBack", () => {
  it("is the page the link was on, query and all", () => {
    assert.equal(roundTrip("/"), "/");
    assert.equal(
      roundTrip("/wordbook?group=missed&page=2"),
      "/wordbook?group=missed&page=2",
    );
  });

  it("is the same page when the link was on the premium screen itself", () => {
    assert.equal(roundTrip("/premium?from=%2Farcade"), "/arcade");
    assert.equal(roundTrip("/premium"), "/");
  });

  it("is the hub when no page is named, or it isn't one of ours", () => {
    for (const from of [
      null,
      undefined,
      ["/arcade", "/daily"],
      "",
      "arcade",
      "https://example.com/",
      "//example.com",
      "/\\example.com",
      "/\t/example.com",
      // Our own host, but a path that is another site as a link.
      "/.//example.com",
      "/..//example.com",
      "/a/..//example.com",
      "javascript:alert(1)",
      "/premium",
      "/premium?from=/premium",
    ]) {
      assert.equal(premiumBack(from), "/");
    }
  });
});
