/**
 * Unit tests for how long a game waits for the server: a read that hangs is
 * given up after 5 seconds and one that fails at once, while the read's
 * retry goes on and can still bring the answer.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { afterEach, describe, it, type TestContext } from "node:test";

import {
  onlineManager,
  QueryClient,
  type QueryFunctionContext,
  QueryObserver,
  type QueryObserverResult,
} from "@tanstack/react-query";

import {
  awaitingRead,
  readAfresh,
  readSignal,
  unanswered,
} from "./readLimit.ts";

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
    unanswered: () => unanswered(result),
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

describe("a read with no connection", () => {
  afterEach(() => onlineManager.setOnline(true));

  it("holds no game up: it is paused, never tried", async (t) => {
    mockTimers(t);
    onlineManager.setOnline(false);

    const client = new QueryClient();

    // As the app's provider does: it listens for the connection.
    client.mount();
    t.after(() => client.unmount());

    const book = read(client, 100);

    await pass(t, 100);
    assert.deepEqual(
      [book.tries(), book.waiting(), book.unanswered()],
      [0, false, true],
    );

    // Back online, it is read after all.
    onlineManager.setOnline(true);
    await pass(t, 1);
    assert.equal(book.unanswered(), false);
    await pass(t, 200);
    assert.deepEqual([book.unanswered(), book.data()], [false, "words"]);
    client.clear();
  });

  it("has no answer once it fails, and may still while it loads", async (t) => {
    mockTimers(t);

    const client = new QueryClient();
    const book = read(client, "fail", "fail");

    assert.equal(book.unanswered(), false);
    await pass(t, 2000);
    assert.equal(book.unanswered(), true);
    client.clear();
  });
});

describe("a visit to the daily while the hub's read is failing", () => {
  /** The hub's read of a server that hangs or refuses until `mend`, with the retries a device gives it. */
  function hub(client: QueryClient, broken: "hang" | "fail") {
    let up = false;
    const options = {
      queryKey: ["daily"],
      retry: 3,
      queryFn: (context: QueryFunctionContext) => {
        const signal = readSignal(context);

        return new Promise<string>((resolve, reject) => {
          signal.addEventListener("abort", () =>
            reject(new Error("timed out")),
          );

          if (up) {
            resolve("today");
          } else if (broken === "fail") {
            reject(new Error("500"));
          }
        });
      },
    };
    const open = (own: object = {}) => {
      const observer = new QueryObserver(client, { ...options, ...own });

      observer.subscribe(() => undefined);

      return observer;
    };

    return {
      card: open(),
      /** DAILY tapped: the screen's own observer, as `DailyGate` has it. */
      visit: async () => {
        const observer = open({ refetchOnMount: false });

        await readAfresh(client, options.queryKey, () => observer.refetch());

        return observer;
      },
      mend: () => {
        up = true;
      },
    };
  }

  for (const broken of ["hang", "fail"] as const) {
    for (const known of [true, false]) {
      it(`asks for itself when the hub's read did ${broken}, ${known ? "a status known" : "none read yet"}`, async (t) => {
        mockTimers(t);

        const client = new QueryClient();

        if (known) {
          client.setQueryData(["daily"], "yesterday");
          // Out of date by the time the hub asks.
          await pass(t, 100);
        }

        const { card, visit, mend } = hub(client, broken);

        // The first try is over, and a retry is waiting or under way.
        await pass(t, broken === "hang" ? 7000 : 500);
        assert.equal(card.getCurrentResult().failureCount, 1);
        mend();

        const daily = await visit();

        assert.equal(daily.getCurrentResult().failureCount, 0);
        await pass(t, 100);
        assert.equal(daily.getCurrentResult().data, "today");
        assert.equal(daily.getCurrentResult().isFetchedAfterMount, true);
        client.clear();
      });
    }
  }

  it("has its own 5 seconds on a second visit, and leaves the hub trying", async (t) => {
    mockTimers(t);

    const client = new QueryClient();
    const { card, visit, mend } = hub(client, "hang");
    const first = await visit();

    await pass(t, 5100);
    assert.equal(first.getCurrentResult().failureCount, 1);
    first.destroy();

    const second = await visit();

    await pass(t, 4900);
    assert.equal(second.getCurrentResult().failureCount, 0);
    await pass(t, 200);
    assert.equal(second.getCurrentResult().failureCount, 1);
    second.destroy();
    mend();
    await pass(t, 1500);
    assert.equal(card.getCurrentResult().data, "today");
    client.clear();
  });
});
