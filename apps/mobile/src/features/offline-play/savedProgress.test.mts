/**
 * Unit tests for the progress OFFLINE PLAY keeps on the phone: every read
 * comes back as it was, days included, after the app is closed; an answer
 * of an old shape is left out; and it goes when the switch is turned off,
 * with no other account ever given it.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it, type TestContext } from "node:test";

import { QueryClient } from "@tanstack/react-query";
import {
  type PersistQueryClientOptions,
  persistQueryClientRestore,
  persistQueryClientSubscribe,
} from "@tanstack/react-query-persist-client";

import { savedProgress } from "./savedProgress.ts";

const DAY = new Date("2026-12-20T10:00:00.000Z");

/** A phone's storage, each write taking a moment as SQLite's do. */
function phone({ full = false } = {}) {
  const kept = new Map<string, string>();
  const moment = () => new Promise((resolve) => setImmediate(resolve));
  const phoneStorage = {
    full,
    kept,
    getItem: async (key: string) => {
      await moment();

      return kept.get(key) ?? null;
    },
    setItem: async (key: string, value: string) => {
      await moment();

      if (phoneStorage.full) {
        throw new Error("disk full");
      }

      kept.set(key, value);
    },
    removeItem: async (key: string) => {
      await moment();
      kept.delete(key);
    },
  };

  return phoneStorage;
}

const newClient = () => new QueryClient();

const optionsOf = (
  queryClient: QueryClient,
  saved: ReturnType<typeof savedProgress>,
): PersistQueryClientOptions => ({ queryClient, ...saved.persistOptions });

/** The app opened again on this phone: what its reads hold before any connection. */
async function openAgain(
  storage: ReturnType<typeof phone>,
  account = "a1",
  on = true,
) {
  const client = newClient();
  const saved = savedProgress(client, storage, account, on);

  await persistQueryClientRestore(optionsOf(client, saved));
  await saved.restored();

  return client;
}

const COUNTS = { due: 0, learning: 1, new: 0, solid: 0 };
const BOOK = {
  book: {
    counts: COUNTS,
    tomorrow: 0,
    groups: {
      due: [],
      learning: [
        {
          itemId: "w1",
          kinds: [
            { kind: "toTarget", right: 1, wrong: 0, timeouts: 0, run: 1 },
          ],
          right: 1,
          misses: 0,
          timeouts: 0,
          firstSeenAt: DAY,
          lastMissedAt: null,
          averageMs: 900,
          label: { label: "learning", due: DAY },
          lastAt: DAY,
          nextDue: DAY,
          studied: false,
        },
      ],
      new: [],
      solid: [],
    },
    whole: true,
    at: DAY,
  },
  boards: { weeks: [], today: null },
  missed: 1,
};
const SERIES = {
  since: DAY,
  firstWeek: false,
  points: [{ end: DAY, solid: 1, right: 80, speedMs: 900, tooSlow: 5 }],
  solid: 1,
  solidChange: null,
  window: { right: 80, speedMs: 900, tooSlow: 5 },
  before: null,
};
const WORD_STATS = {
  rightInARow: 1,
  recall: 0.9,
  right: 1,
  total: 1,
  firstSeenAt: DAY,
  label: "learning",
  answers: [
    {
      at: DAY,
      minigame: "word-strike",
      direction: "toTarget",
      outcome: "correct",
      answerMs: 900,
    },
  ],
  lanes: { at: DAY, firstDay: DAY, games: [] },
};
const EASY_ROWS = ["easy", "normal", "hard"].map((key) => ({
  by: "difficulty",
  key,
  series: key === "easy" ? SERIES : null,
  week: null,
  words: null,
  label: null,
}));

/** One answer of each read OFFLINE PLAY keeps, as the app holds it. */
const READS = [
  [["premium", "a1"], { onSale: true, premium: true }],
  [["best", "ko-en", "wordbies"], 1200],
  [["due", "ko-en"], [{ itemId: "w1", promptKind: "toBase", recall: 0.4 }]],
  [
    ["missed", "ko-en", ["toTarget", "toBase"]],
    { toTarget: ["w1"], toBase: [] },
  ],
  [["wordbook", "ko-en"], BOOK],
  [["word-stats", "ko-en", "w1"], WORD_STATS],
  [
    ["progress", "ko-en", "3m"],
    { series: SERIES, coverage: [{ tier: 1, size: 9, seen: 3, solid: 1 }] },
  ],
  [["breakdown", "ko-en", "4w", "difficulty"], EASY_ROWS],
  [["story", "ko-en"], { cleared: { cafe: "easy" }, notes: { w1: "A note" } }],
  [["lessons", "ko-en"], { done: { food: [1, 2] } }],
] as const;

describe("saved progress", () => {
  for (const [key, answer] of READS) {
    it(`brings ${key[0]} back after a full close`, async () => {
      const storage = phone();
      const client = newClient();

      client.setQueryData(key, answer);
      await savedProgress(client, storage, "a1", false).save(() =>
        Promise.resolve(),
      );

      const opened = await openAgain(storage);

      assert.deepEqual(opened.getQueryData(key), answer);
      // Kept however long no screen shows it.
      assert.equal(
        opened.getQueryCache().find({ queryKey: key })?.gcTime,
        Infinity,
      );
    });
  }

  it("brings it back however long ago it was saved", async (t) => {
    const storage = phone();
    const client = newClient();

    client.setQueryData(["best", "ko-en", "wordbies"], 7);
    await savedProgress(client, storage, "a1", false).save(() =>
      Promise.resolve(),
    );
    t.mock.timers.enable({ apis: ["Date"], now: Date.now() + 90 * 86_400_000 });

    const opened = await openAgain(storage);

    assert.equal(opened.getQueryData(["best", "ko-en", "wordbies"]), 7);
  });

  it("asks for a best score again, the saved one showing until it is in", async () => {
    const storage = phone();
    const client = newClient();
    const queryKey = ["best", "ko-en", "wordbies"];

    client.setQueryData(queryKey, 7);
    await savedProgress(client, storage, "a1", false).save(() =>
      Promise.resolve(),
    );

    const opened = await openAgain(storage);
    // As `bestQuery` is read: once per run of the app.
    const read = () =>
      opened.query({
        queryKey,
        queryFn: () => Promise.resolve(9),
        staleTime: Infinity,
      });

    assert.equal(opened.getQueryData(queryKey), 7);
    assert.equal(await read(), 9);
  });

  it("keeps the last answer of a read that has failed since", async () => {
    const storage = phone();
    const client = newClient();
    const queryKey = ["story", "ko-en"];
    const answer = { cleared: {}, notes: {} };

    client.setQueryData(queryKey, answer);
    await assert.rejects(
      client.query({
        queryKey,
        queryFn: () => Promise.reject(new Error("500")),
        staleTime: -1,
      }),
    );
    await savedProgress(client, storage, "a1", false).save(() =>
      Promise.resolve(),
    );

    const state = (await openAgain(storage)).getQueryState(queryKey);

    assert.deepEqual([state?.data, state?.status], [answer, "success"]);
  });

  it("leaves out an answer of an old shape, and keeps the rest", async () => {
    const storage = phone();
    const client = newClient();

    client.setQueryData(["wordbook", "ko-en"], { words: [] });
    client.setQueryData(["breakdown", "gone", "4w", "skill"], EASY_ROWS);
    client.setQueryData(["best", "ko-en", "wordbies"], 7);
    await savedProgress(client, storage, "a1", false).save(() =>
      Promise.resolve(),
    );

    const opened = await openAgain(storage);

    assert.deepEqual(
      opened
        .getQueryCache()
        .getAll()
        .map((q) => q.queryKey),
      [["best", "ko-en", "wordbies"]],
    );
  });

  it("saves nothing else the app has read", async () => {
    const storage = phone();
    const client = newClient();

    client.setQueryData(["daily", "ko-en"], { status: {}, ahead: 0 });
    await savedProgress(client, storage, "a1", false).save(() =>
      Promise.resolve(),
    );

    const opened = await openAgain(storage);

    assert.deepEqual(opened.getQueryCache().getAll(), []);
  });

  it("never gives one account another's", async () => {
    const storage = phone();
    const client = newClient();

    client.setQueryData(["best", "ko-en", "wordbies"], 7);
    await savedProgress(client, storage, "a1", false).save(() =>
      Promise.resolve(),
    );

    const other = await openAgain(storage, "a2");
    const own = await openAgain(storage, "a1");

    assert.deepEqual(other.getQueryCache().getAll(), []);
    assert.equal(own.getQueryData(["best", "ko-en", "wordbies"]), 7);
  });
});

describe("turning OFFLINE PLAY on", () => {
  it("fails when a read does, with nothing saved", async () => {
    const storage = phone();
    const client = newClient();

    client.setQueryData(["best", "ko-en", "wordbies"], 7);
    await assert.rejects(
      savedProgress(client, storage, "a1", false).save(() =>
        Promise.reject(new Error("offline")),
      ),
    );
    assert.equal(storage.kept.size, 0);
  });

  it("fails when the phone can't keep it", async () => {
    const storage = phone({ full: true });

    await assert.rejects(
      savedProgress(newClient(), storage, "a1", false).save(() =>
        Promise.resolve(),
      ),
    );
    assert.equal(storage.kept.size, 0);
  });

  it("fails when the player signs out while it saves", async () => {
    const storage = phone();
    const saved = savedProgress(newClient(), storage, "a1", false);
    const saving = saved.save(() => new Promise((r) => setTimeout(r, 5)));
    // Listening before the wait: on a busy machine the save fails during it.
    const failed = assert.rejects(saving);

    await saved.forget();
    await failed;
    assert.equal(storage.kept.size, 0);
  });
});

describe("saved progress while the app runs", () => {
  /** The phone with OFFLINE PLAY on or off, saving as the provider does; TanStack Query's own second between saves is run down. */
  function running(t: TestContext, on: boolean) {
    t.mock.timers.enable({ apis: ["setTimeout", "Date"], now: DAY });

    const storage = phone();
    const client = newClient();
    const saved = savedProgress(client, storage, "a1", on);
    const stop = persistQueryClientSubscribe(optionsOf(client, saved));

    t.after(stop);

    return {
      storage,
      client,
      saved,
      pass: async () => {
        for (let i = 0; i < 20; i += 1) {
          t.mock.timers.tick(200);
          await new Promise((resolve) => setImmediate(resolve));
        }
      },
    };
  }

  it("keeps what a screen reads newer", async (t) => {
    const { storage, client, pass } = running(t, true);

    client.setQueryData(["best", "ko-en", "wordbies"], 7);
    await pass();
    client.setQueryData(["best", "ko-en", "wordbies"], 9);
    await pass();

    const opened = await openAgain(storage);

    assert.equal(opened.getQueryData(["best", "ko-en", "wordbies"]), 9);
  });

  it("keeps nothing while it is off", async (t) => {
    const { storage, client, pass } = running(t, false);

    client.setQueryData(["best", "ko-en", "wordbies"], 7);
    await pass();
    assert.equal(storage.kept.size, 0);
  });

  it("removes it when turned off, a save under way included", async (t) => {
    const { storage, client, saved, pass } = running(t, true);

    client.setQueryData(["best", "ko-en", "wordbies"], 7);
    await pass();
    assert.equal(storage.kept.size, 1);

    // One save starting, and one waiting its turn.
    client.setQueryData(["best", "ko-en", "wordbies"], 8);
    client.setQueryData(["best", "ko-en", "wordbies"], 9);
    await saved.forget();
    await pass();
    assert.equal(storage.kept.size, 0);
  });
});
