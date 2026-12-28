/**
 * Unit tests for where the Progress page's findings are practised on this site.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { practiceHref } from "./practiceHref.ts";

describe("practiceHref", () => {
  it("opens study mode on a deck's or a topic's words", () => {
    assert.equal(practiceHref({ deck: "mixed" }), "/study/session?deck=mixed");
    assert.equal(practiceHref({ deck: "slow" }), "/study/session?deck=slow");
    assert.equal(practiceHref({ topic: "food" }), "/study/session?topic=food");
  });

  it("opens the game that practises each weak way", () => {
    assert.deepEqual(
      (["toTarget", "toBase", "gap", "listening", "typing"] as const).map(
        (way) => practiceHref({ way }),
      ),
      [
        "/arcade/wordbies?direction=toTarget",
        "/arcade/wordbies?direction=toBase",
        "/study/session?type=gap-guard",
        "/arcade/dance-off",
        "/arcade/wordbies?difficulty=normal",
      ],
    );
  });
});
