/**
 * Unit tests for the Progress page's URL (#596): the defaults, 4 WEEKS
 * and SKILL (#604), are left out.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { progressHref } from "./progressUrl.ts";

describe("progressHref", () => {
  it("leaves 4 WEEKS out of the URL", () => {
    assert.equal(progressHref("4w"), "/wordbook/progress");
    assert.equal(progressHref("all"), "/wordbook/progress?window=all");
  });

  it("keeps the breakdown, leaving SKILL out", () => {
    assert.equal(progressHref("4w", "skill"), "/wordbook/progress");
    assert.equal(progressHref("4w", "prompt"), "/wordbook/progress?by=prompt");
    assert.equal(
      progressHref("3m", "difficulty"),
      "/wordbook/progress?window=3m&by=difficulty",
    );
  });
});
