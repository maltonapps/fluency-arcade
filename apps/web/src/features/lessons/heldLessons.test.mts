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

/** The module keeps state for the page load, so each test loads its own copy. */
let page: typeof HeldLessons;
let loads = 0;

async function reload() {
  loads += 1;
  page = (await import(
    `./heldLessons.ts?${String(loads)}`
  )) as typeof HeldLessons;
}

beforeEach(async () => {
  storage.clear();
  await reload();
});

const held = (packId = "ko-en") => parseLessonsDone(page.readHeld(packId));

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
    page.holdLesson("ko-en", "food", 2);
    page.holdLesson("ko-en", "food", 1);
    assert.deepEqual(held(), { food: [1, 2] });

    await reload();
    assert.deepEqual(held(), { food: [1, 2] });
  });

  it("stays held for the page load when the browser refuses storage", (t) => {
    t.mock.method(localStorage, "setItem", () => {
      throw new Error("blocked");
    });
    page.holdLesson("ko-en", "food", 1);

    assert.deepEqual(held(), { food: [1] });
  });
});

describe("sending the held lessons", () => {
  it("sends every pack's to the account, then holds none", async () => {
    const { sends, add } = server();

    page.holdLesson("ko-en", "food", 1);
    page.holdLesson("es-en", "home", 2);
    await page.sendHeld("a", add);

    assert.deepEqual(sends, [
      ["a", "ko-en", { food: [1] }],
      ["a", "es-en", { home: [2] }],
    ]);
    assert.deepEqual(held(), {});
    assert.deepEqual(held("es-en"), {});
    assert.equal(storage.has(lessonsDoneKey("ko-en")), false);
  });

  it("sends nothing when none are held", async () => {
    const { sends, add } = server();

    await page.sendHeld("a", add);
    assert.deepEqual(sends, []);
  });

  it("leaves nothing for a second account on the browser", async () => {
    const { sends, add } = server();

    page.holdLesson("ko-en", "food", 1);
    await page.sendHeld("a", add);
    await page.sendHeld("b", add);

    assert.deepEqual(
      sends.map(([account]) => account),
      ["a"],
    );
    assert.deepEqual(parseLessonsDone(page.readSent("a", "ko-en")), {
      food: [1],
    });
    assert.equal(page.readSent("b", "ko-en"), null);
    assert.equal(page.readSent(null, "ko-en"), null);
  });

  it("keeps them when the send fails or the account is refused, and sends them the next time", async () => {
    page.holdLesson("ko-en", "food", 1);
    await page.sendHeld("a", () => Promise.reject(new Error("offline")));
    assert.deepEqual(held(), { food: [1] });
    await page.sendHeld("a", () => Promise.resolve(false));
    assert.deepEqual(held(), { food: [1] });
    assert.equal(page.readSent("a", "ko-en"), null);

    await reload();
    const { sends, add } = server();

    await page.sendHeld("a", add);
    assert.deepEqual(sends, [["a", "ko-en", { food: [1] }]]);
    assert.deepEqual(held(), {});
  });

  it("keeps a lesson finished during the send for the next one", async () => {
    const { sends, add } = server();

    page.holdLesson("ko-en", "food", 1);
    await page.sendHeld("a", (...sent) => {
      page.holdLesson("ko-en", "food", 2);

      return add(...sent);
    });
    assert.deepEqual(held(), { food: [2] });

    await page.sendHeld("a", add);
    assert.deepEqual(sends.at(1), ["a", "ko-en", { food: [2] }]);
    assert.deepEqual(parseLessonsDone(page.readSent("a", "ko-en")), {
      food: [1, 2],
    });
  });

  it("never shows a square empty on the way: a lesson is in the sent ones before it stops being held", async () => {
    Object.assign(window, {
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    });
    page.holdLesson("ko-en", "food", 1);

    const shown: boolean[] = [];
    const stop = page.subscribeHeld(() => {
      shown.push(
        page.readHeld("ko-en") != null || page.readSent("a", "ko-en") != null,
      );
    });

    await page.sendHeld("a", server().add);
    stop();
    assert.ok(shown.length > 0);
    assert.ok(shown.every(Boolean));
  });
});
