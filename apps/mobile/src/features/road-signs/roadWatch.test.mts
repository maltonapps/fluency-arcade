/**
 * Unit tests for a Road signs run while the app is in the background
 * (#1452): a sign that passed unseen is shown again, and a round that came
 * due waits.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { roadWatch } from "./roadWatch.ts";

const NOTHING = { showAgain: false, deal: false };

describe("roadWatch", () => {
  it("lets a sign seen to its end pass", () => {
    const watch = roadWatch();

    watch.signUp(2000);
    assert.equal(watch.signGone(), true);
  });

  it("shows a sign again when its time ran out in the background", () => {
    const watch = roadWatch();

    watch.signUp(2000);
    watch.appChange(false, 500);
    assert.equal(watch.signGone(), false);
    assert.deepEqual(watch.appChange(true, 9000), {
      showAgain: true,
      deal: false,
    });
  });

  it("shows it again when the timers slept too and the return comes first, the late timer passing nothing", () => {
    const watch = roadWatch();

    watch.signUp(2000);
    watch.appChange(false, 500);
    assert.deepEqual(watch.appChange(true, 9000), {
      showAgain: true,
      deal: false,
    });
    assert.equal(watch.signGone(), false);
  });

  it("lets a sign go on when the app is back before it has gone", () => {
    const watch = roadWatch();

    watch.signUp(2000);
    watch.appChange(false, 500);
    assert.deepEqual(watch.appChange(true, 900), NOTHING);
    assert.equal(watch.signGone(), true);
  });

  it("shows a sign again each time it passes unseen, and only then", () => {
    const watch = roadWatch();

    watch.signUp(2000);
    watch.appChange(false, 500);
    watch.appChange(true, 9000);
    watch.signUp(11_000);
    watch.appChange(false, 9500);
    assert.equal(watch.appChange(true, 20_000).showAgain, true);
    watch.signUp(22_000);
    assert.equal(watch.signGone(), true);
    watch.appChange(false, 23_000);
    assert.deepEqual(watch.appChange(true, 30_000), NOTHING);
  });

  it("forgets a sign taken down by BACK", () => {
    const watch = roadWatch();

    watch.signUp(2000);
    watch.signDown();
    watch.appChange(false, 500);
    assert.deepEqual(watch.appChange(true, 9000), NOTHING);
  });

  it("deals the next round at once while the app is in front, and once it is back otherwise", () => {
    const watch = roadWatch();

    assert.equal(watch.roundDue(), true);
    watch.appChange(false, 500);
    assert.equal(watch.roundDue(), false);
    assert.deepEqual(watch.appChange(true, 9000), {
      showAgain: false,
      deal: true,
    });
    watch.appChange(false, 9500);
    assert.deepEqual(watch.appChange(true, 9900), NOTHING);
  });
});
