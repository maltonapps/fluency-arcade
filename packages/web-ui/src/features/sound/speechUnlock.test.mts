/**
 * Unit tests for the once-per-page speech unlock.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { createSpeechUnlock } from "./speechUnlock.ts";

describe("createSpeechUnlock", () => {
  const counted = () => {
    const calls = { spoken: 0 };
    const unlock = createSpeechUnlock(() => {
      calls.spoken += 1;
    });

    return { calls, unlock };
  };

  it("waits past a touch's pointer events for its touchend, then never speaks again", () => {
    const { calls, unlock } = counted();

    assert.equal(unlock("pointerdown"), false);
    assert.equal(unlock("pointerup"), false);
    assert.equal(
      calls.spoken,
      0,
      "a touch's pointer events aren't a gesture to iOS",
    );

    assert.equal(unlock("touchend"), true);
    assert.equal(calls.spoken, 1);

    unlock("click");
    unlock("keydown");
    assert.equal(unlock("touchend"), true);
    assert.equal(calls.spoken, 1, "never again on this page");
  });

  it("speaks on a mouse click or a key press", () => {
    const mouse = counted();

    mouse.unlock("pointerdown");
    mouse.unlock("pointerup");
    assert.equal(mouse.unlock("click"), true);
    assert.equal(mouse.calls.spoken, 1);

    const keys = counted();

    assert.equal(keys.unlock("keydown"), true);
    assert.equal(keys.calls.spoken, 1);
  });
});
