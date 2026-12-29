/**
 * Unit tests for what LESSONS shows (#1481): the account's done lessons
 * joined with those the phone holds, and when a tile opens a lesson.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";

import {
  onlineManager,
  QueryClient,
  QueryObserver,
} from "@tanstack/react-query";

import { lessonsQuery } from "./lessonsQuery.ts";
import { lessonsShown, topicHref } from "./lessonsShown.ts";

const HELD = { food: [3] };

/** LESSONS open on a server's answer: what it shows at first, and once `settled` says the read has got that far. */
async function shownWith(
  answer: () => Promise<Response>,
  settled: (read: { failureCount: number; isSuccess: boolean }) => boolean,
) {
  const client = new QueryClient();
  const query = lessonsQuery("ko-en", answer);
  const observer = new QueryObserver(client, query);
  const first = lessonsShown(
    HELD,
    observer.getOptimisticResult(client.defaultQueryOptions(query)),
  );

  try {
    return await new Promise<{
      first: typeof first;
      then: ReturnType<typeof lessonsShown>;
    }>((resolve) => {
      observer.subscribe((read) => {
        if (settled(read)) {
          resolve({ first, then: lessonsShown(HELD, read) });
        }
      });
    });
  } finally {
    observer.destroy();
    client.clear();
  }
}

afterEach(() => onlineManager.setOnline(true));

describe("the lessons LESSONS shows", () => {
  it("are the account's and the phone's together, once the account is read", async () => {
    const { first, then } = await shownWith(
      () => Promise.resolve(Response.json({ done: { food: [1], home: [2] } })),
      (read) => read.isSuccess,
    );

    // A tile pressed before then would open a lesson the account has done.
    assert.deepEqual(first, { done: HELD, opens: false });
    assert.deepEqual(then, { done: { food: [1, 3], home: [2] }, opens: true });
  });

  it("are the phone's when the account can't be read, and a tile opens at the first failure", async () => {
    for (const answer of [
      () => Promise.reject(new Error("offline")),
      () => Promise.resolve(Response.json({ lessons: [] })),
    ]) {
      const { then } = await shownWith(answer, (read) => read.failureCount > 0);

      assert.deepEqual(then, { done: HELD, opens: true });
    }
  });

  it("are the phone's with no connection, and a tile opens at once", () => {
    onlineManager.setOnline(false);

    const observer = new QueryObserver(
      new QueryClient(),
      lessonsQuery("ko-en", () => Promise.reject(new Error("offline"))),
    );
    const stop = observer.subscribe(() => {});

    assert.deepEqual(lessonsShown(HELD, observer.getCurrentResult()), {
      done: HELD,
      opens: true,
    });
    stop();
  });

  it("wait for the phone's own, which take a moment to be read", () => {
    assert.deepEqual(
      lessonsShown(undefined, {
        data: { done: { food: [1] } },
        isPending: false,
        failureCount: 0,
        isPaused: false,
      }),
      { done: { food: [1] }, opens: false },
    );
  });
});

describe("where a topic's tile goes", () => {
  it("is its next lesson not done, or the first again once all are", () => {
    const shown = { done: { food: [1, 2], home: [1] }, opens: true };

    assert.equal(topicHref("food", 5, shown), "/study/lessons/food?n=3");
    assert.equal(topicHref("home", 1, shown), "/study/lessons/home?n=1");
    assert.equal(topicHref("body", 4, shown), "/study/lessons/body?n=1");
  });

  it("is the lesson page with no number while the account is still being read", () => {
    assert.equal(
      topicHref("food", 5, { done: { food: [1] }, opens: false }),
      "/study/lessons/food",
    );
  });
});
