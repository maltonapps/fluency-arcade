/**
 * Unit tests for the mobile app's Wordbook route
 * (`GET /api/packs/[packId]/wordbook`), with the session and the read
 * stubbed.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type {
  AppWordbook,
  FocusToday,
} from "@fluency-arcade/core/features/wordbook/wordbook";
import { appWordbookFromJson } from "@fluency-arcade/core/features/wordbook/wordbookJson";

import { wordbookGet } from "./wordbookGet.ts";

const WORDBOOK: AppWordbook = {
  book: {
    counts: { due: 1, learning: 0, new: 0, solid: 0 },
    tomorrow: 0,
    groups: {
      due: [
        {
          itemId: "w1",
          kinds: [
            { kind: "toTarget", right: 1, wrong: 2, timeouts: 0, run: 2 },
          ],
          right: 1,
          misses: 2,
          timeouts: 0,
          firstSeenAt: new Date("2026-12-01T10:00:00Z"),
          lastMissedAt: new Date("2026-12-06T10:00:00Z"),
          averageMs: 2400,
          label: { label: "due", recall: 0.5, missedAt: null },
          lastAt: new Date("2026-12-06T10:00:00Z"),
          nextDue: new Date("2026-12-06T10:10:00Z"),
          studied: false,
        },
      ],
      learning: [],
      new: [],
      solid: [],
    },
    whole: true,
    at: new Date("2026-12-08T10:00:00Z"),
  },
  boards: {
    weeks: [{ solid: 0, right: 0.3 }],
    today: {
      due: [{ itemId: "w1", recall: 0.5, missKind: "toTarget" }],
      answerMs: 2400,
      trouble: [],
      weakTopic: null,
      weakWay: null,
      mixedUp: null,
      slow: null,
    },
  },
  missed: 1,
};
const ctx = (packId: string) => ({ params: Promise.resolve({ packId }) });
const get = (path: string) => new Request(`http://localhost${path}`);
const signedIn = () => Promise.resolve("u1");
const guest = () => Promise.resolve(null);
const unlocked = () => Promise.resolve(false);
/** A free account while premium is on sale. */
const locked = () => Promise.resolve(true);

describe("wordbookGet", () => {
  it("answers the signed-in account's groups and boards in the pack", async () => {
    const asked: unknown[] = [];
    const GET = wordbookGet({
      currentUserId: signedIn,
      readStatsLock: unlocked,
      readAppWordbook: (userId, packId) => {
        asked.push([userId, packId]);

        return Promise.resolve(WORDBOOK);
      },
    });
    const res = await GET(get("/api/packs/es-en/wordbook"), ctx("es-en"));

    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), JSON.parse(JSON.stringify(WORDBOOK)));
    assert.deepEqual(asked, [["u1", "es-en"]]);
    assert.equal(res.headers.get("Cache-Control"), "private, no-store");
  });

  it("answers 401 for a guest, without reading anything", async () => {
    const GET = wordbookGet({
      currentUserId: guest,
      readStatsLock: unlocked,
      readAppWordbook: () => assert.fail("a guest has no Wordbook"),
    });
    const res = await GET(get("/api/packs/es-en/wordbook"), ctx("es-en"));

    assert.equal(res.status, 401);
  });

  it("answers 404 when the read doesn't know the pack", async () => {
    const GET = wordbookGet({
      currentUserId: signedIn,
      readStatsLock: unlocked,
      readAppWordbook: () => Promise.resolve(null),
    });
    const res = await GET(get("/api/packs/xx-yy/wordbook"), ctx("xx-yy"));

    assert.equal(res.status, 404);
  });

  it("sends a free account the first trouble word alone, no weak spot and no answer time", async () => {
    const missed = (itemId: string) => ({
      itemId,
      right: 1,
      total: 9,
      missedLast: 3,
    });
    const today: FocusToday = {
      due: [{ itemId: "w1", recall: 0.5, missKind: "toTarget" }],
      answerMs: 2400,
      trouble: [missed("t1"), missed("t2")],
      weakTopic: { topic: "food", solid: 31, total: 44 },
      weakWay: { way: "toTarget", right: 48, rest: 71 },
      mixedUp: { itemIds: ["m1", "m2"], times: 4 },
      slow: { count: 12, slowest: { itemId: "s1", typicalMs: 4200 } },
    };
    const GET = wordbookGet({
      currentUserId: signedIn,
      readStatsLock: locked,
      readAppWordbook: () =>
        Promise.resolve({
          ...WORDBOOK,
          boards: { ...WORDBOOK.boards, today },
        }),
    });
    const sent = await (
      await GET(get("/api/packs/es-en/wordbook"), ctx("es-en"))
    ).text();

    assert.doesNotMatch(sent, /2400|4200|t2|food|"m1"|"s1"|48/);

    // The app reads it: every word is there, with what is due.
    const book = appWordbookFromJson(JSON.parse(sent));

    assert.equal(book?.book.groups.due.length, 1);
    assert.deepEqual(book.boards.today?.due, today.due);
    assert.deepEqual(book.boards.today.trouble, [missed("t1")]);
    assert.deepEqual(book.boards.today.locked, {
      trouble: 1,
      spots: ["weakTopic", "weakWay", "mixedUp", "slow"],
    });
  });

  it("sends a free account nothing its too-slow answers can be worked out from", async () => {
    const [entry] = WORDBOOK.book.groups.due;
    const GET = wordbookGet({
      currentUserId: signedIn,
      readStatsLock: locked,
      readAppWordbook: () =>
        Promise.resolve({
          ...WORDBOOK,
          book: {
            ...WORDBOOK.book,
            groups: {
              ...WORDBOOK.book.groups,
              due: [
                {
                  ...entry,
                  kinds: [
                    {
                      kind: "toTarget",
                      right: 1,
                      wrong: 2,
                      timeouts: 3,
                      run: 0,
                    },
                  ],
                  misses: 5,
                  timeouts: 3,
                },
              ],
            },
          },
        }),
    });
    const res = await GET(get("/api/packs/es-en/wordbook"), ctx("es-en"));
    const [word] = appWordbookFromJson(await res.json())?.book.groups.due ?? [];

    assert.equal(word.misses, 5);
    assert.equal(word.timeouts, 0);
    assert.deepEqual(word.kinds, [
      { kind: "toTarget", right: 1, wrong: 5, timeouts: 0, run: 0 },
    ]);
  });
});
