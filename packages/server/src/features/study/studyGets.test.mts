/**
 * Unit tests for the due cards route (`GET /api/packs/[packId]/due`) and the
 * missed lists route (`GET /api/packs/[packId]/missed?kind=…`), with the
 * session, the pack check and the reads stubbed.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { dueGet } from "./dueGet.ts";
import { missedGet } from "./missedGet.ts";

const CARDS = [
  { itemId: "gato.cat", promptKind: "toTarget", recall: 0.4 },
  { itemId: "perro.dog", promptKind: "toBase", recall: 0.7 },
] as const;
const ctx = (packId: string) => ({ params: Promise.resolve({ packId }) });
const get = (path: string) =>
  new Request(`http://localhost/api/packs/es-en/${path}`);
const signedIn = () => Promise.resolve("u1");
const guest = () => Promise.resolve(null);

describe("dueGet", () => {
  it("answers the signed-in account's due cards in the pack, as read", async () => {
    const asked: unknown[] = [];
    const GET = dueGet({
      currentUserId: signedIn,
      isPackId: () => true,
      readDueCards: (userId, packId) => {
        asked.push([userId, packId]);

        return Promise.resolve([...CARDS]);
      },
    });
    const res = await GET(get("due"), ctx("es-en"));

    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), CARDS);
    assert.deepEqual(asked, [["u1", "es-en"]]);
    assert.equal(res.headers.get("Cache-Control"), "private, no-store");
  });

  it("answers 401 for a guest, without reading anything", async () => {
    const GET = dueGet({
      currentUserId: guest,
      isPackId: () => true,
      readDueCards: () => assert.fail("a guest has no due cards"),
    });
    const res = await GET(get("due"), ctx("es-en"));

    assert.equal(res.status, 401);
    assert.equal(res.headers.get("Cache-Control"), "private, no-store");
  });

  it("answers no due cards for a pack that isn't one, without reading", async () => {
    const GET = dueGet({
      currentUserId: signedIn,
      isPackId: () => false,
      readDueCards: () => assert.fail("not a pack"),
    });
    const res = await GET(get("due"), ctx("xx-yy"));

    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), []);
  });
});

describe("missedGet", () => {
  it("answers the signed-in account's missed lists for the prompt kinds asked for", async () => {
    const asked: unknown[] = [];
    const GET = missedGet({
      currentUserId: signedIn,
      isPackId: () => true,
      readMissedLists: (userId, packId, kinds) => {
        asked.push([userId, packId, kinds]);

        return Promise.resolve({ toTarget: ["gato.cat"], gap: [] });
      },
    });
    const res = await GET(get("missed?kind=toTarget&kind=gap"), ctx("es-en"));

    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), { toTarget: ["gato.cat"], gap: [] });
    assert.deepEqual(asked, [["u1", "es-en", ["toTarget", "gap"]]]);
    assert.equal(res.headers.get("Cache-Control"), "private, no-store");
  });

  it("answers 401 for a guest, without reading anything", async () => {
    const GET = missedGet({
      currentUserId: guest,
      isPackId: () => true,
      readMissedLists: () => assert.fail("a guest has no missed items"),
    });
    const res = await GET(get("missed?kind=toTarget"), ctx("es-en"));

    assert.equal(res.status, 401);
    assert.equal(res.headers.get("Cache-Control"), "private, no-store");
  });

  it("answers an empty list per kind for a pack that isn't one, without reading", async () => {
    const GET = missedGet({
      currentUserId: signedIn,
      isPackId: () => false,
      readMissedLists: () => assert.fail("not a pack"),
    });
    const res = await GET(get("missed?kind=toBase"), ctx("xx-yy"));

    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), { toBase: [] });
  });

  for (const query of ["", "?kind=shouting", "?kind=toTarget&kind=nope"]) {
    it(`answers no missed lists for kinds that aren't prompt kinds ("${query}"), without reading`, async () => {
      const GET = missedGet({
        currentUserId: signedIn,
        isPackId: () => true,
        readMissedLists: () => assert.fail("not prompt kinds"),
      });
      const res = await GET(get(`missed${query}`), ctx("es-en"));

      assert.equal(res.status, 200);
      assert.deepEqual(await res.json(), {});
    });
  }
});
