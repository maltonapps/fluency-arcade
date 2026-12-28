/**
 * Unit tests for the lessons a browser holds until they are on an account
 * (#1480), with the browser's storage and the server action stubbed.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { beforeEach, describe, it } from "node:test";

import {
  type LessonsDone,
  lessonsDoneKey,
  parseLessonsDone,
} from "@fluency-arcade/core/features/lessons/lessonsDone";

import type * as HeldLessons from "./heldLessons.ts";

const storage = new Map<string, string>();
const localStorage = {
  getItem: (key: string) => storage.get(key) ?? null,
  setItem: (key: string, value: string) => void storage.set(key, value),
  removeItem: (key: string) => void storage.delete(key),
};

Object.assign(globalThis, { window: { localStorage } });

/** The module as one tab loads it: each keeps its own state for the page load. */
let loads = 0;

async function newTab() {
  loads += 1;

  return (await import(
    `./heldLessons.ts?${String(loads)}`
  )) as typeof HeldLessons;
}

let page: typeof HeldLessons;

beforeEach(async () => {
  storage.clear();
  page = await newTab();
});

/** What the browser's storage holds of a pack's lessons: an account's own, or those with no name. */
const held = (account: string | null = null, packId = "ko-en") =>
  parseLessonsDone(storage.get(lessonsDoneKey(packId, account)) ?? null);
/** The done lessons the page shows, besides those it was rendered with. */
const shown = (account: string | null, packId = "ko-en") =>
  parseLessonsDone(page.readDoneHere(account, packId));

const offline = () => Promise.reject(new Error("offline"));
const refused = () => Promise.resolve(false);

/** A server that keeps what it is sent, by account and pack. */
function server() {
  const sends: [string, string, LessonsDone][] = [];

  return {
    sends,
    add: (account: string, packId: string, done: LessonsDone) => {
      sends.push([account, packId, done]);

      return Promise.resolve(true);
    },
  };
}

describe("a finished lesson", () => {
  it("is held in the browser, and still is after a reload", async () => {
    page.holdLesson(null, "ko-en", "food", 2);
    page.holdLesson(null, "ko-en", "food", 1);
    page = await newTab();

    assert.deepEqual(held(), { food: [1, 2] });
    assert.deepEqual(shown(null), { food: [1, 2] });
  });

  it("is held under the account that did it, apart from a guest's", () => {
    page.holdLesson("a", "ko-en", "food", 1);
    page.holdLesson(null, "ko-en", "food", 2);

    assert.deepEqual(held("a"), { food: [1] });
    assert.deepEqual(held(), { food: [2] });
    assert.deepEqual(shown("a"), { food: [1, 2] });
    assert.deepEqual(shown("b"), { food: [2] });
    assert.deepEqual(shown(null), { food: [2] });
  });

  it("stays held for the page load when the browser refuses storage", (t) => {
    t.mock.method(localStorage, "setItem", () => {
      throw new Error("blocked");
    });
    page.holdLesson(null, "ko-en", "food", 1);
    page.holdLesson(null, "ko-en", "food", 2);

    assert.deepEqual(shown(null), { food: [1, 2] });
  });
});

describe("sending the held lessons", () => {
  it("sends every pack's, a guest's and the account's own, then holds none", async () => {
    const { sends, add } = server();

    page.holdLesson(null, "ko-en", "food", 1);
    page.holdLesson("a", "ko-en", "food", 2);
    page.holdLesson("a", "es-en", "home", 2);
    await page.sendHeld("a", add);

    assert.deepEqual(sends, [
      ["a", "ko-en", { food: [1] }],
      ["a", "ko-en", { food: [2] }],
      ["a", "es-en", { home: [2] }],
    ]);
    assert.equal(storage.size, 0);
    assert.deepEqual(shown("a"), { food: [1, 2] });
  });

  it("sends nothing when none are held", async () => {
    const { sends, add } = server();

    await page.sendHeld("a", add);
    assert.deepEqual(sends, []);
  });

  it("leaves a guest's sent lessons to no second account, nor to a guest", async () => {
    const { sends, add } = server();

    page.holdLesson(null, "ko-en", "food", 1);
    await page.sendHeld("a", add);
    await page.sendHeld("b", add);

    assert.deepEqual(
      sends.map(([account]) => account),
      ["a"],
    );
    assert.deepEqual(shown("b"), {});
    assert.deepEqual(shown(null), {});
  });

  for (const [why, fail] of [
    ["fails", offline],
    ["is refused, as another account has signed in", refused],
  ] as const) {
    it(`keeps an account's lesson for that account when its send ${why}: another gets nothing, and it goes when the first is back`, async () => {
      const { sends, add } = server();

      page.holdLesson("a", "ko-en", "food", 1);
      await page.sendHeld("a", fail);
      page = await newTab();

      await page.sendHeld("b", add);
      assert.deepEqual(sends, []);
      assert.deepEqual(shown("b"), {});
      assert.deepEqual(shown("a"), { food: [1] });

      await page.sendHeld("a", add);
      assert.deepEqual(sends, [["a", "ko-en", { food: [1] }]]);
      assert.equal(storage.size, 0);
    });
  }

  it("keeps a guest's lessons when the send fails, and sends them the next time", async () => {
    const { sends, add } = server();

    page.holdLesson(null, "ko-en", "food", 1);
    await page.sendHeld("a", offline);
    assert.deepEqual(held(), { food: [1] });

    await page.sendHeld("a", add);
    assert.deepEqual(sends, [["a", "ko-en", { food: [1] }]]);
  });

  it("keeps a lesson finished during the send for the next one", async () => {
    const { sends, add } = server();

    page.holdLesson("a", "ko-en", "food", 1);
    await page.sendHeld("a", (...sent) => {
      page.holdLesson("a", "ko-en", "food", 2);

      return add(...sent);
    });
    assert.deepEqual(held("a"), { food: [2] });

    await page.sendHeld("a", add);
    assert.deepEqual(sends.at(1), ["a", "ko-en", { food: [2] }]);
    assert.deepEqual(shown("a"), { food: [1, 2] });
  });

  it("never shows a square empty on the way", async () => {
    Object.assign(window, {
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    });
    page.holdLesson(null, "ko-en", "food", 1);

    const seen: LessonsDone[] = [];
    const stop = page.subscribeHeld(() => {
      seen.push(shown("a"));
    });

    await page.sendHeld("a", server().add);
    stop();
    assert.deepEqual(seen, [{ food: [1] }]);
  });
});

describe("lessons open in two tabs", () => {
  it("keep every lesson a guest finishes, whichever tab it was in", async () => {
    const other = await newTab();

    page.holdLesson(null, "ko-en", "food", 1);
    other.holdLesson(null, "ko-en", "food", 2);
    page.holdLesson(null, "ko-en", "food", 3);

    assert.deepEqual(held(), { food: [1, 2, 3] });
  });

  it("send the lesson the other tab couldn't", async () => {
    const other = await newTab();
    const { sends, add } = server();

    page.holdLesson("a", "ko-en", "food", 1);
    await page.sendHeld("a", offline);
    other.holdLesson("a", "ko-en", "food", 2);
    await other.sendHeld("a", offline);
    await page.sendHeld("a", add);

    assert.deepEqual(sends, [["a", "ko-en", { food: [1, 2] }]]);
    assert.equal(storage.size, 0);
  });
});
