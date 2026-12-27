/**
 * Unit tests for the level check's way back, one step at a time (#1397).
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { firstOf, withBack } from "./stepHistory.ts";

type State = { step: number; ticks: string[] };
type Action = { type: "tick"; id: string } | { type: "next" };

const LAST = 3;

/** Three steps with ticks: NEXT on the last does nothing. */
const steps = withBack<State, Action>(
  (s, a) => {
    if (a.type === "tick") {
      return { ...s, ticks: [...s.ticks, a.id] };
    }

    return s.step < LAST ? { step: s.step + 1, ticks: [] } : s;
  },
  ["tick"],
);
const START = firstOf<State>({ step: 1, ticks: [] });

const play = (...actions: (Action | "back")[]) => actions.reduce(steps, START);

const NEXT: Action = { type: "next" };
const tick = (id: string): Action => ({ type: "tick", id });

describe("withBack", () => {
  it("goes back to the step before, with its answers kept", () => {
    assert.deepEqual(play(tick("a"), tick("b"), NEXT, "back").now, {
      step: 1,
      ticks: ["a", "b"],
    });
  });

  it("goes back one step at a time, whatever was ticked on the way", () => {
    const third = [tick("a"), NEXT, tick("b"), tick("c"), NEXT] as const;

    assert.deepEqual(play(...third, tick("d"), "back").now, {
      step: 2,
      ticks: ["b", "c"],
    });
    assert.deepEqual(play(...third, "back", "back").now, {
      step: 1,
      ticks: ["a"],
    });
  });

  it("stays on the first step", () => {
    assert.deepEqual(play(tick("a"), "back").now, { step: 1, ticks: ["a"] });
    assert.equal(play(NEXT, "back").before.length, 0);
  });

  it("counts no step for an action that changed nothing", () => {
    assert.equal(play(NEXT, NEXT, NEXT, NEXT, "back").now.step, LAST - 1);
  });
});
