/**
 * Unit tests for how long a game waits for the server: a read that hangs is
 * given up after 5 seconds and one that fails at once, while the read's
 * retry goes on and can still bring the answer.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it, type TestContext } from "node:test";

import {
  QueryClient,
  QueryObserver,
  type QueryObserverResult,
} from "@tanstack/react-query";

import { awaitingRead, readSignal } from "./readLimit.ts";

/** Node's mock timers leave `AbortSignal.timeout` alone, so it is given one that runs on them. */
function mockTimers(t: TestContext) {
  t.mock.timers.enable({ apis: ["setTimeout", "Date"] });
  t.mock.method(AbortSignal, "timeout", (ms: number) => {
    const controller = new AbortController();

    setTimeout(() => controller.abort(), ms);

    return controller.signal;
  });
}

/** Lets the promises settled so far, and what they start, run. */
const settle = () => new Promise((resolve) => setImmediate(resolve));

/** Moves the clock on, a step at a time, as retries start their own timers. */
async function pass(t: TestContext, ms: number) {
  for (let left = ms; left > 0; left -= 100) {
    t.mock.timers.tick(Math.min(100, left));
    await settle();
  }
}

/** A server that takes each time (ms) in turn to answer; null never answers, and "fail" refuses at once. */
function read(client: QueryClient, ...answers: (number | null | "fail")[]) {
  let tries = 0;
  const observer = new QueryObserver(client, {
    queryKey: ["read"],
    retry: 1,
    queryFn: (context) => {
      const answer = answers.at(tries) ?? null;
      const signal = readSignal(context);

      tries += 1;

      return new Promise<string>((resolve, reject) => {
        signal.addEventListener("abort", () => reject(new Error("timed out")));

        if (answer === "fail") {
          reject(new Error("500"));
        } else if (answer !== null) {
          setTimeout(() => resolve("words"), answer);
        }
      });
    },
  });
  let result: QueryObserverResult<string> = observer.getCurrentResult();

  observer.subscribe((next) => {
    result = next;
  });

  return {
    waiting: () => awaitingRead(result),
    data: () => result.data,
    tries: () => tries,
  };
}

describe("a read a game waits for", () => {
  it("is waited for until it answers", async (t) => {
    mockTimers(t);

    const client = new QueryClient();
    const book = read(client, 3000);

    await pass(t, 2900);
    assert.equal(book.waiting(), true);
    await pass(t, 200);
    assert.deepEqual([book.waiting(), book.data()], [false, "words"]);
    client.clear();
  });

  it("is given up after 5 seconds when the connection hangs", async (t) => {
    mockTimers(t);

    const client = new QueryClient();
    const book = read(client);

    await pass(t, 4900);
    assert.equal(book.waiting(), true);
    await pass(t, 200);
    assert.deepEqual([book.waiting(), book.data()], [false, undefined]);
    client.clear();
  });

  it("is given up as soon as it fails", async (t) => {
    mockTimers(t);

    const client = new QueryClient();
    const book = read(client, "fail");

    await pass(t, 100);
    assert.equal(book.waiting(), false);
    client.clear();
  });

  it("never holds the game again while it is retried, and the retry has longer to answer", async (t) => {
    mockTimers(t);

    const client = new QueryClient();
    const book = read(client, null, 8000);

    await pass(t, 5100);

    for (let i = 0; i < 85; i += 1) {
      await pass(t, 100);
      assert.equal(book.waiting(), false);
    }

    await pass(t, 1000);
    assert.deepEqual([book.tries(), book.data()], [2, "words"]);
    client.clear();
  });

  it("gives up a hung retry too, so it can be asked again", async (t) => {
    mockTimers(t);

    const client = new QueryClient();

    read(client);
    await pass(t, 40_000);
    assert.equal(client.getQueryState(["read"])?.fetchStatus, "idle");
    client.clear();
  });
});
