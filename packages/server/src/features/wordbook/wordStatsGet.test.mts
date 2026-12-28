/**
 * Unit tests for the word stats route
 * (`GET /api/packs/[packId]/words/[itemId]/stats`), with the session and the
 * round log read stubbed.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { installedAppGames } from "@fluency-arcade/core/features/wordbook/installedAppGames";
import type { WordbookDetail } from "@fluency-arcade/core/features/wordbook/wordbook";
import { wordStatsFromJson } from "@fluency-arcade/core/features/wordbook/wordbookJson";

import { wordStatsGet } from "./wordStatsGet.ts";

const DETAIL: WordbookDetail = {
  rightInARow: 3,
  recall: 0.52,
  right: 9,
  total: 14,
  firstSeenAt: new Date("2026-11-21T09:00:00.000Z"),
  label: "learning",
  answers: [
    {
      at: new Date("2026-12-08T09:00:00.000Z"),
      minigame: "word-strike",
      direction: "toBase",
      outcome: "correct",
      answerMs: 1600,
    },
    {
      at: new Date("2026-12-07T09:00:00.000Z"),
      minigame: "gap-guard",
      direction: null,
      outcome: "timeout",
      answerMs: null,
    },
  ],
  lanes: {
    at: new Date("2026-12-08T10:00:00.000Z"),
    firstDay: new Date("2026-11-18T10:00:00.000Z"),
    games: [],
  },
};

const ctx = (packId: string, itemId: string) => ({
  params: Promise.resolve({ packId, itemId }),
});

const request = new Request("http://localhost/api/packs/x/words/y/stats");
const unlocked = () => Promise.resolve(false);
/** A free account while premium is on sale. */
const locked = () => Promise.resolve(true);

describe("wordStatsGet", () => {
  it("answers 200 with the signed-in account's stats for the item, reading the session once", async () => {
    const asked: unknown[] = [];
    let sessionReads = 0;
    const GET = wordStatsGet({
      currentUserId: () => {
        sessionReads += 1;

        return Promise.resolve("u1");
      },
      readStatsLock: unlocked,
      loadWordbookItem: (userId, packId, itemId) => {
        asked.push([userId, packId, itemId]);

        return Promise.resolve(DETAIL);
      },
    });
    const res = await GET(request, ctx("es-en", "gato.cat"));

    assert.equal(res.status, 200);
    // Days go over the wire as ISO strings.
    assert.deepEqual(
      await res.json(),
      JSON.parse(
        JSON.stringify({ ...DETAIL, games: installedAppGames(DETAIL.answers) }),
      ),
    );
    // The session is read once: the handler passes the account on.
    assert.deepEqual(asked, [["u1", "es-en", "gato.cat"]]);
    assert.equal(sessionReads, 1);
  });

  it("sends the label and every answer read, which the mobile app reads back as they were", async () => {
    const GET = wordStatsGet({
      currentUserId: () => Promise.resolve("u1"),
      readStatsLock: unlocked,
      loadWordbookItem: () => Promise.resolve(DETAIL),
    });
    const res = await GET(request, ctx("es-en", "gato.cat"));

    assert.deepEqual(wordStatsFromJson(await res.json()), DETAIL);
  });

  it("still sends every field the app builds already installed read, BY GAME's games with their answers", async () => {
    const GET = wordStatsGet({
      currentUserId: () => Promise.resolve("u1"),
      readStatsLock: unlocked,
      loadWordbookItem: () => Promise.resolve(DETAIL),
    });
    const sent: unknown = await (
      await GET(request, ctx("es-en", "gato.cat"))
    ).json();

    assert.ok(typeof sent === "object" && sent !== null);

    // What the app's `wordStatsFromJson` required before #1049.
    for (const key of [
      "rightInARow",
      "recall",
      "right",
      "total",
      "firstSeenAt",
      "games",
      "lanes",
    ]) {
      assert.ok(key in sent, key);
    }

    assert.deepEqual("games" in sent && sent.games, [
      {
        minigame: "word-strike",
        direction: "toBase",
        right: 1,
        total: 1,
        weak: false,
        strip: [JSON.parse(JSON.stringify(DETAIL.answers[0]))],
      },
      {
        minigame: "gap-guard",
        direction: null,
        right: 0,
        total: 1,
        weak: false,
        strip: [JSON.parse(JSON.stringify(DETAIL.answers[1]))],
      },
    ]);
  });

  it("answers 401 for a guest, without reading the round log", async () => {
    let read = false;
    const GET = wordStatsGet({
      currentUserId: () => Promise.resolve(null),
      readStatsLock: unlocked,
      loadWordbookItem: () => {
        read = true;

        return Promise.resolve(DETAIL);
      },
    });
    const res = await GET(request, ctx("es-en", "gato.cat"));

    assert.equal(res.status, 401);
    assert.equal(read, false);
  });

  it("answers 404 for an unknown pack or an item not in the pack", async () => {
    const GET = wordStatsGet({
      currentUserId: () => Promise.resolve("u1"),
      readStatsLock: unlocked,
      loadWordbookItem: () => Promise.resolve(null),
    });
    const res = await GET(request, ctx("xx-yy", "nope"));

    assert.equal(res.status, 404);
  });

  it("is private and never stored, whatever the answer", async () => {
    const answers = [
      { userId: "u1", detail: DETAIL },
      { userId: null, detail: DETAIL },
      { userId: "u1", detail: null },
    ];

    for (const { userId, detail } of answers) {
      const GET = wordStatsGet({
        currentUserId: () => Promise.resolve(userId),
        readStatsLock: unlocked,
        loadWordbookItem: () => Promise.resolve(detail),
      });
      const res = await GET(request, ctx("es-en", "gato.cat"));

      assert.equal(res.headers.get("Cache-Control"), "private, no-store");
    }
  });

  it("sends a free account the facts with no answers or times, in a shape every installed app reads", async () => {
    const GET = wordStatsGet({
      currentUserId: () => Promise.resolve("u1"),
      readStatsLock: locked,
      loadWordbookItem: () =>
        Promise.resolve({
          ...DETAIL,
          lanes: {
            ...DETAIL.lanes,
            games: [
              {
                minigame: "word-strike",
                direction: "toBase",
                right: 7,
                total: 11,
                weak: true,
                typicalMs: 1633,
                slots: [{ typicalMs: 1633, misses: 4 }],
              },
            ],
          },
        }),
    });
    const sent = await (await GET(request, ctx("es-en", "gato.cat"))).text();

    assert.doesNotMatch(sent, /1600|1633|timeout|"misses"/);

    const stats: unknown = JSON.parse(sent);

    assert.ok(typeof stats === "object" && stats && "games" in stats);
    assert.deepEqual(stats.games, []);

    const read = wordStatsFromJson(stats);

    assert.equal(read?.rightInARow, 3);
    assert.deepEqual(read.locked, {
      games: [{ minigame: "word-strike", direction: "toBase" }],
    });
  });
});
