/**
 * Unit tests for the game over route
 * (`GET /api/packs/[packId]/game-over?item=…`), with the session and the
 * reads stubbed.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { gameOverGet } from "./gameOverGet.ts";

const READS = { totals: { "gato.cat": 3 }, notes: { "gato.cat": "A note." } };
const ctx = (packId: string) => ({ params: Promise.resolve({ packId }) });
const get = (query: string) =>
  new Request(`http://localhost/api/packs/es-en/game-over${query}`);

describe("gameOverGet", () => {
  it("answers the signed-in account's game over reads for the items asked about, in order", async () => {
    const asked: unknown[] = [];
    const GET = gameOverGet({
      currentUserId: () => Promise.resolve("u1"),
      readGameOverReads: (userId, packId, itemIds) => {
        asked.push([userId, packId, itemIds]);

        return Promise.resolve(READS);
      },
    });
    const res = await GET(get("?item=gato.cat&item=perro.dog"), ctx("es-en"));

    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), READS);
    assert.deepEqual(asked, [["u1", "es-en", ["gato.cat", "perro.dog"]]]);
    assert.equal(res.headers.get("Cache-Control"), "private, no-store");
  });

  it("answers 401 for a guest, without reading anything", async () => {
    const GET = gameOverGet({
      currentUserId: () => Promise.resolve(null),
      readGameOverReads: () => assert.fail("a guest gets nothing back"),
    });
    const res = await GET(get("?item=gato.cat"), ctx("es-en"));

    assert.equal(res.status, 401);
  });

  it("answers 404 when the read refuses the pack or the items", async () => {
    const GET = gameOverGet({
      currentUserId: () => Promise.resolve("u1"),
      readGameOverReads: () => Promise.resolve(null),
    });
    const res = await GET(get(""), ctx("xx-yy"));

    assert.equal(res.status, 404);
  });
});
