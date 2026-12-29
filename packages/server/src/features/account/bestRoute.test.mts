/**
 * Unit tests for the best score route
 * (`GET` and `PUT /api/packs/[packId]/bests/[minigameId]`), with the session,
 * the read and the write stubbed.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { PLAYED_AS_HEADER } from "@fluency-arcade/core/lib/playedAsHeader";

import { bestGet, bestPut } from "./bestRoute.ts";

const URL = "http://localhost/api/packs/es-en/bests/word-strike";
const ctx = (packId: string, minigameId: string) => ({
  params: Promise.resolve({ packId, minigameId }),
});
const put = (body: string) => new Request(URL, { method: "PUT", body });

describe("bestGet", () => {
  it("answers the signed-in account's best in that minigame, 0 when it has none", async () => {
    const GET = bestGet({
      currentUserId: () => Promise.resolve("u1"),
      isPackId: (id) => id === "es-en",
      readBests: (userId, packId) =>
        Promise.resolve(
          userId === "u1" && packId === "es-en" ? { "word-strike": 420 } : {},
        ),
    });

    const res = await GET(new Request(URL), ctx("es-en", "word-strike"));

    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), { best: 420 });
    assert.equal(res.headers.get("Cache-Control"), "private, no-store");

    const none = await GET(new Request(URL), ctx("es-en", "gap-guard"));

    assert.deepEqual(await none.json(), { best: 0 });
  });

  it("answers 401 for a guest, without reading any best", async () => {
    const GET = bestGet({
      currentUserId: () => Promise.resolve(null),
      isPackId: () => true,
      readBests: () => assert.fail("a guest has no best"),
    });
    const res = await GET(new Request(URL), ctx("es-en", "word-strike"));

    assert.equal(res.status, 401);
  });

  it("answers 404 for an unknown pack", async () => {
    const GET = bestGet({
      currentUserId: () => Promise.resolve("u1"),
      isPackId: () => false,
      readBests: () => assert.fail("not a pack"),
    });
    const res = await GET(new Request(URL), ctx("xx-yy", "word-strike"));

    assert.equal(res.status, 404);
  });
});

describe("bestPut", () => {
  it("hands the score to the write with the path's pack and minigame", async () => {
    const written: unknown[] = [];
    const PUT = bestPut({
      currentUserId: () => Promise.resolve("u1"),
      writeBest: (userId, entry) => {
        written.push([userId, entry]);

        return Promise.resolve(true);
      },
    });
    const res = await PUT(put('{"score":430}'), ctx("es-en", "word-strike"));

    assert.equal(res.status, 204);
    assert.deepEqual(written, [
      ["u1", { packId: "es-en", minigameId: "word-strike", score: 430 }],
    ]);
  });

  it("answers 401 for a guest and writes nothing", async () => {
    const PUT = bestPut({
      currentUserId: () => Promise.resolve(null),
      writeBest: () => assert.fail("a guest keeps no best"),
    });
    const res = await PUT(put('{"score":430}'), ctx("es-en", "word-strike"));

    assert.equal(res.status, 401);
  });

  it("answers 400 for a score the write refuses or a body that isn't JSON", async () => {
    const PUT = bestPut({
      currentUserId: () => Promise.resolve("u1"),
      writeBest: () => Promise.resolve(false),
    });

    for (const body of ['{"score":-1}', "not json", "null"]) {
      const res = await PUT(put(body), ctx("es-en", "word-strike"));

      assert.equal(res.status, 400);
    }
  });

  it("answers 412 for a score made as another account and writes nothing", async () => {
    const PUT = bestPut({
      currentUserId: () => Promise.resolve("u2"),
      writeBest: () => assert.fail("not this account's best"),
    });
    const request = put('{"score":430}');

    request.headers.set(PLAYED_AS_HEADER, "u1");
    assert.equal((await PUT(request, ctx("es-en", "word-strike"))).status, 412);
  });
});
