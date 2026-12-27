import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { cameFrom } from "./cameFrom.ts";

const SITE = "https://site.invalid";

/** The browser's entries at `paths`, on the one at `index`. */
const history = (paths: (string | null)[], index: number) => ({
  entries: () => paths.map((p) => ({ url: p === null ? null : SITE + p })),
  currentEntry: { index },
});

describe("cameFrom", () => {
  it("is true when the entry before this one is the page", () => {
    const h = history(["/", "/wordbook/progress", "/premium?from=x"], 2);

    assert.equal(cameFrom("/wordbook/progress", h), true);
  });

  it("takes the page in any state its query names", () => {
    const h = history(["/wordbook?q=a&due=40", "/premium"], 1);

    assert.equal(cameFrom("/wordbook?due=40&q=a", h), true);
  });

  it("is false for another page, or one further back", () => {
    const h = history(["/wordbook/progress", "/account", "/premium"], 2);

    assert.equal(cameFrom("/wordbook/progress", h), false);
    assert.equal(cameFrom("/", h), false);
  });

  it("is false on a direct link, with nothing before it", () => {
    assert.equal(cameFrom("/wordbook", history(["/premium"], 0)), false);
  });

  it("is false for an entry the browser hides, and in a browser without the Navigation API", () => {
    assert.equal(cameFrom("/", history([null, "/premium"], 1)), false);
    assert.equal(cameFrom("/", undefined), false);
    assert.equal(
      cameFrom("/", { entries: () => [], currentEntry: null }),
      false,
    );
  });
});
