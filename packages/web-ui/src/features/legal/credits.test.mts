/**
 * Unit tests for the Credits page's lists: every pack is credited, and a library's credit comes from its `package.json`.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { listPacks } from "@fluency-arcade/core/packs/index";
import type { PackMeta } from "@fluency-arcade/core/packs/types";

import { libraryCredit, missingCredits } from "./credits.ts";

const credit = {
  name: "List",
  author: "Someone",
  url: "https://example.com/",
  licence: "CC0",
  usage: "Words.",
};
const pack = (id: string, credits?: PackMeta["credits"]): PackMeta => ({
  id,
  credits,
  target: {
    code: "xx",
    name: "Test",
    nativeName: "Test",
    dir: "ltr",
    script: "latin",
  },
  base: {
    code: "en",
    name: "English",
    nativeName: "English",
    dir: "ltr",
    script: "latin",
  },
  flag: [{ fill: "#FFFFFF", rects: [[0, 0, 24, 16]] }],
});

describe("missingCredits", () => {
  it("is empty when every pack has credits", () => {
    assert.deepEqual(missingCredits([pack("aa-en", [credit])]), []);
  });

  it("names a pack with no credits, or an empty list", () => {
    assert.deepEqual(missingCredits([pack("aa-en"), pack("bb-en", [])]), [
      "aa-en has no credits",
      "bb-en has no credits",
    ]);
  });

  it("finds nothing missing in the registry", () => {
    assert.deepEqual(missingCredits(listPacks()), []);
  });
});

describe("libraryCredit", () => {
  it("takes the licence and the homepage", () => {
    assert.deepEqual(
      libraryCredit({
        name: "zod",
        license: "MIT",
        homepage: "https://zod.dev",
      }),
      {
        name: "zod",
        licence: "MIT",
        url: "https://zod.dev",
      },
    );
  });

  it("falls back to the repository, as a web address", () => {
    const url = (repository: unknown) =>
      libraryCredit({ name: "x", license: "MIT", homepage: null, repository })
        .url;

    assert.equal(
      url({ type: "git", url: "git+https://github.com/a/b.git" }),
      "https://github.com/a/b",
    );
    assert.equal(url("a/b"), "https://github.com/a/b");
    assert.equal(url("github:a/b"), "https://github.com/a/b");
    assert.equal(url("gitlab:a/b"), "https://gitlab.com/a/b");
    assert.equal(url("bitbucket:a/b"), "https://bitbucket.org/a/b");
    assert.equal(url(undefined), null);
  });

  it("shows the licence we use of a dual-licensed package", () => {
    assert.equal(
      libraryCredit({ name: "jszip", license: "(MIT OR GPL-3.0-or-later)" })
        .licence,
      "MIT",
    );
  });
});
