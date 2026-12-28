/**
 * Unit tests for the mobile app's Progress routes
 * (`GET /api/packs/[packId]/progress?window=` and its breakdown,
 * `.../progress/breakdown?window=&by=`), with the session and the read
 * stubbed.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type { BreakdownRow } from "@fluency-arcade/core/features/progress-page/breakdown";
import {
  type Progress,
  progressFromJson,
} from "@fluency-arcade/core/features/progress-page/progressJson";

import { breakdownGet, progressGet } from "./progressGet.ts";

const PROGRESS: Progress = {
  series: {
    since: new Date("2026-10-02T09:00:00Z"),
    firstWeek: false,
    points: [
      {
        end: new Date("2026-12-08T12:00:00Z"),
        solid: 4,
        right: 0.8,
        speedMs: 2400,
        tooSlow: 0.1,
      },
    ],
    solid: 4,
    solidChange: 2,
    window: { right: 0.8, speedMs: 2400, tooSlow: 0.1 },
    before: null,
  },
  coverage: [{ tier: 1, size: 40, seen: 12, solid: 4 }],
};
const ctx = (packId: string) => ({ params: Promise.resolve({ packId }) });
const get = (path: string) => new Request(`http://localhost${path}`);
const signedIn = () => Promise.resolve("u1");
const guest = () => Promise.resolve(null);
const unlocked = () => Promise.resolve(false);
/** A free account while premium is on sale. */
const locked = () => Promise.resolve(true);

describe("progressGet", () => {
  it("answers the signed-in account's progress in the pack and window", async () => {
    const asked: unknown[] = [];
    const GET = progressGet({
      currentUserId: signedIn,
      readStatsLock: unlocked,
      readAppProgress: (userId, packId, window) => {
        asked.push([userId, packId, window]);

        return Promise.resolve(PROGRESS);
      },
    });
    const res = await GET(
      get("/api/packs/es-en/progress?window=3m"),
      ctx("es-en"),
    );

    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), JSON.parse(JSON.stringify(PROGRESS)));
    assert.deepEqual(asked, [["u1", "es-en", "3m"]]);
    assert.equal(res.headers.get("Cache-Control"), "private, no-store");
  });

  it("reads 4 WEEKS when the window is missing or unknown", async () => {
    const asked: unknown[] = [];
    const GET = progressGet({
      currentUserId: signedIn,
      readStatsLock: unlocked,
      readAppProgress: (_userId, _packId, window) => {
        asked.push(window);

        return Promise.resolve(PROGRESS);
      },
    });

    await GET(get("/api/packs/es-en/progress"), ctx("es-en"));
    await GET(get("/api/packs/es-en/progress?window=1y"), ctx("es-en"));

    assert.deepEqual(asked, ["4w", "4w"]);
  });

  it("answers 401 for a guest, without reading anything", async () => {
    const GET = progressGet({
      currentUserId: guest,
      readStatsLock: unlocked,
      readAppProgress: () => assert.fail("a guest has no progress"),
    });
    const res = await GET(get("/api/packs/es-en/progress"), ctx("es-en"));

    assert.equal(res.status, 401);
  });

  it("answers 404 when the read doesn't know the pack", async () => {
    const GET = progressGet({
      currentUserId: signedIn,
      readStatsLock: unlocked,
      readAppProgress: () => Promise.resolve(null),
    });
    const res = await GET(get("/api/packs/xx-yy/progress"), ctx("xx-yy"));

    assert.equal(res.status, 404);
  });
});

describe("progressGet for a free account", () => {
  const read = async (window: string) => {
    const GET = progressGet({
      currentUserId: signedIn,
      readStatsLock: locked,
      readAppProgress: () => Promise.resolve(PROGRESS),
    });

    return (
      await GET(get(`/api/packs/es-en/progress?window=${window}`), ctx("es-en"))
    ).text();
  };

  it("sends no answer speed or share too slow, and says that they are locked", async () => {
    const sent = await read("4w");

    assert.doesNotMatch(sent, /2400|"tooSlow":0/);
    assert.match(sent, /"right":0.8/);

    const progress = progressFromJson(JSON.parse(sent));

    assert.equal(progress?.locked, true);
    assert.equal(progress.series.points.length, 1);
  });

  it("sends no point of 3 MONTHS or ALL TIME, in a shape every installed app reads", async () => {
    for (const window of ["3m", "all"]) {
      const sent = await read(window);

      assert.doesNotMatch(sent, /2400|"tooSlow":0|"right":0/);
      assert.deepEqual(progressFromJson(JSON.parse(sent))?.series.points, []);
    }
  });
});

const ROWS: BreakdownRow[] = [
  {
    by: "difficulty",
    key: "easy",
    series: PROGRESS.series,
    week: { solidChange: 1, right: 0.8, before: null },
    words: null,
    label: null,
  },
];

describe("breakdownGet", () => {
  it("answers the account's breakdown rows in the pack, window and breakdown", async () => {
    const asked: unknown[] = [];
    const GET = breakdownGet({
      currentUserId: signedIn,
      readStatsLock: unlocked,
      readAppBreakdown: (userId, packId, window, by) => {
        asked.push([userId, packId, window, by]);

        return Promise.resolve(ROWS);
      },
    });
    const res = await GET(
      get("/api/packs/ko-en/progress/breakdown?window=all&by=difficulty"),
      ctx("ko-en"),
    );

    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), JSON.parse(JSON.stringify(ROWS)));
    assert.deepEqual(asked, [["u1", "ko-en", "all", "difficulty"]]);
    assert.equal(res.headers.get("Cache-Control"), "private, no-store");
  });

  it("reads GAME, for the app builds already installed, over 4 WEEKS when they are missing or unknown, and SKILL when asked", async () => {
    const asked: unknown[] = [];
    const GET = breakdownGet({
      currentUserId: signedIn,
      readStatsLock: unlocked,
      readAppBreakdown: (_userId, _packId, window, by) => {
        asked.push([window, by]);

        return Promise.resolve(ROWS);
      },
    });

    await GET(get("/api/packs/ko-en/progress/breakdown"), ctx("ko-en"));
    await GET(
      get("/api/packs/ko-en/progress/breakdown?window=1y&by=colour"),
      ctx("ko-en"),
    );
    await GET(
      get("/api/packs/ko-en/progress/breakdown?by=skill"),
      ctx("ko-en"),
    );

    assert.deepEqual(asked, [
      ["4w", "game"],
      ["4w", "game"],
      ["4w", "skill"],
    ]);
  });

  it("answers 401 for a guest, without reading anything", async () => {
    const GET = breakdownGet({
      currentUserId: guest,
      readStatsLock: unlocked,
      readAppBreakdown: () => assert.fail("a guest has no breakdown"),
    });
    const res = await GET(
      get("/api/packs/ko-en/progress/breakdown"),
      ctx("ko-en"),
    );

    assert.equal(res.status, 401);
  });

  it("answers 404 when the read doesn't know the pack", async () => {
    const GET = breakdownGet({
      currentUserId: signedIn,
      readStatsLock: unlocked,
      readAppBreakdown: () => Promise.resolve(null),
    });
    const res = await GET(
      get("/api/packs/xx-yy/progress/breakdown"),
      ctx("xx-yy"),
    );

    assert.equal(res.status, 404);
  });

  it("answers a free account no rows, read by the app as never played, and reads none", async () => {
    const GET = breakdownGet({
      currentUserId: signedIn,
      readStatsLock: locked,
      readAppBreakdown: () => assert.fail("the breakdown is premium"),
    });
    const res = await GET(
      get("/api/packs/ko-en/progress/breakdown"),
      ctx("ko-en"),
    );

    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), []);
  });
});
