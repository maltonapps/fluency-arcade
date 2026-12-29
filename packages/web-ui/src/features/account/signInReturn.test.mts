/**
 * Unit tests for where a provider's sign-in comes back to.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { signInReturn } from "./signInReturn.ts";

const back = (href: string) =>
  signInReturn(new URL(href, "http://127.0.0.1:3000"));

describe("signInReturn", () => {
  it("is the page's path when it has no query", () => {
    assert.equal(back("/wordbook"), "/wordbook");
  });

  it("keeps a scene's deck", () => {
    assert.equal(
      back("/study/session?scene=cafe"),
      "/study/session?scene=cafe",
    );
  });

  it("keeps a game over's missed words", () => {
    assert.equal(
      back("/study/session?missed=word.dog,word.cat&from=wordbies"),
      "/study/session?missed=word.dog,word.cat&from=wordbies",
    );
  });

  it("leaves out a provider link's result and a reset link's return", () => {
    assert.equal(
      back("/account?link=google&error=failed&error_description=x&tab=1"),
      "/account?tab=1",
    );
    assert.equal(back("/?reset=1&token=abc"), "/");
  });

  it("leaves out the hash", () => {
    assert.equal(back("/wordbook?topic=food#top"), "/wordbook?topic=food");
  });
});
