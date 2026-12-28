/**
 * Unit tests for the daily status route (`GET /api/packs/[packId]/daily`),
 * with the session and the read stubbed.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { dailyGet } from "./dailyGet.ts";

const STATUS = { day: "2026-12-07", streak: 3, doneToday: false };
const ctx = (packId: string) => ({ params: Promise.resolve({ packId }) });
const get = () => new Request("http://localhost/api/packs/es-en/daily");

describe("dailyGet", () => {
  it("answers where the signed-in account stands today in the pack's daily challenge", async () => {
    const asked: unknown[] = [];
    const GET = dailyGet({
      currentUserId: () => Promise.resolve("u1"),
      isPackId: () => true,
      readDailyStatus: (userId, packId) => {
        asked.push([userId, packId]);

        return Promise.resolve(STATUS);
      },
    });
    const res = await GET(get(), ctx("es-en"));

    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), STATUS);
    assert.deepEqual(asked, [["u1", "es-en"]]);
    assert.equal(res.headers.get("Cache-Control"), "private, no-store");
  });

  it("answers 401 for a guest, without reading anything", async () => {
    const GET = dailyGet({
      currentUserId: () => Promise.resolve(null),
      isPackId: () => true,
      readDailyStatus: () => assert.fail("a guest has no daily status"),
    });
    const res = await GET(get(), ctx("es-en"));

    assert.equal(res.status, 401);
  });

  it("answers 404 for a pack that isn't one, without reading anything", async () => {
    const GET = dailyGet({
      currentUserId: () => Promise.resolve("u1"),
      isPackId: () => false,
      readDailyStatus: () => assert.fail("no status outside a pack"),
    });
    const res = await GET(get(), ctx("xx-yy"));

    assert.equal(res.status, 404);
  });
});
