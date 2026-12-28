/**
 * Unit tests for the page a sign-in goes back to in a browser (#1535).
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { pageToReturnTo } from "./pageToReturnTo.ts";

const at = (address: string) =>
  pageToReturnTo(new URL(address, "http://localhost"));

describe("pageToReturnTo", () => {
  it("is the page asked for, with what its address says", () => {
    assert.equal(at("/arcade"), "/arcade");
    assert.equal(
      at("/study/session?course=fr-en"),
      "/study/session?course=fr-en",
    );
  });

  it("is none for the first screen, whose PLAY link is kept apart", () => {
    assert.equal(at("/"), null);
    assert.equal(at("/?course=ko-en&game=avalanche-run"), null);
  });

  it("is none for the signed-out player's own screens", () => {
    assert.equal(at("/start"), null);
    assert.equal(at("/sign-in?error=access_denied"), null);
  });

  it("is none for an address that would be read as another site's", () => {
    assert.equal(
      pageToReturnTo({ pathname: "//example.com/arcade", search: "" }),
      null,
    );
  });
});
