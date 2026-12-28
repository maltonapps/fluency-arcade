/**
 * Unit tests for what the finished lessons route answers and is sent
 * (#1519), as each side reads it.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { lessonsReadFromJson, lessonsSendFromJson } from "./lessonsJson.ts";

const NOT_LESSONS = [undefined, null, 3, "food", [], [1, 2]];

describe("the account's done lessons, as the route answers them", () => {
  it("read as lesson numbers by topic, and as none for a player with none", () => {
    assert.deepEqual(lessonsReadFromJson({ done: { food: [1, 3] } }), {
      done: { food: [1, 3] },
    });
    assert.deepEqual(lessonsReadFromJson({ done: {} }), { done: {} });
  });

  it("leave out a topic this build doesn't know, and keep the rest", () => {
    assert.deepEqual(
      lessonsReadFromJson({ done: { cars: [1], home: [2] }, more: true }),
      { done: { home: [2] } },
    );
  });

  it("don't read as none when the answer isn't one", () => {
    for (const v of [
      null,
      "x",
      [],
      {},
      ...NOT_LESSONS.map((done) => ({ done })),
    ]) {
      assert.equal(lessonsReadFromJson(v), null, JSON.stringify(v));
    }
  });
});

describe("lessons sent to be added", () => {
  it("read as the account they were done as and the lessons", () => {
    assert.deepEqual(
      lessonsSendFromJson({
        account: "u1",
        done: { food: [2, 2, 0], cars: [1] },
      }),
      { account: "u1", done: { food: [2] } },
    );
  });

  it("don't read without an account, or without lessons by topic", () => {
    const done = { food: [1] };

    for (const v of [
      null,
      [],
      { done },
      { account: null, done },
      { account: 3, done },
      { account: "", done },
      ...NOT_LESSONS.map((d) => ({ account: "u1", done: d })),
    ]) {
      assert.equal(lessonsSendFromJson(v), null, JSON.stringify(v));
    }
  });
});
