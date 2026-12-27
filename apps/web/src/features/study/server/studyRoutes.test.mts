/**
 * Unit tests for the study shelf route (`GET /api/packs/[packId]/study`)
 * and the study deal route (`POST /api/packs/[packId]/study/deal`), with
 * the session and the reads stubbed.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type { StudyCard } from "@fluency-arcade/core/features/study/flashcards";

import { studyDealPost } from "./studyDealPost.ts";
import { studyShelfGet } from "./studyShelfGet.ts";

const SHELF = {
  due: {
    toTarget: { due: ["gato.cat"], tomorrow: 1, cards: 3 },
    toBase: { due: [], tomorrow: 0, cards: 2 },
  },
  items: 4,
  dueSentences: { toTarget: { "gap-guard": 1 }, toBase: {} },
  answerMs: 4000,
  newWords: { easy: 10, normal: 20, hard: 30 },
  newSentences: { easy: {}, normal: {}, hard: {} },
  trouble: {
    words: 6,
    wordDrills: { words: 6, first: "gato.cat" },
    sentences: {},
    first: { words: "gato.cat" },
    topics: {},
  },
  learning: {
    words: 2,
    wordDrills: { words: 2, first: "gato.cat" },
    sentences: {},
    first: { words: "gato.cat" },
    topics: {},
  },
  justMet: {
    words: 3,
    wordDrills: { words: 3, first: "gato.cat" },
    sentences: {},
    first: { words: "gato.cat" },
    topics: {},
  },
  solid: {
    words: 0,
    wordDrills: { words: 0 },
    sentences: {},
    first: {},
    topics: {},
  },
  dueDecks: {
    toTarget: {
      words: 1,
      wordDrills: { words: 1, first: "gato.cat" },
      sentences: {},
      first: { words: "gato.cat" },
      topics: {},
    },
    toBase: {
      words: 0,
      wordDrills: { words: 0 },
      sentences: {},
      first: {},
      topics: {},
    },
    both: {
      words: 1,
      wordDrills: { words: 1, first: "gato.cat" },
      sentences: {},
      first: { words: "gato.cat" },
      topics: {},
    },
  },
  newDecks: {
    easy: {
      words: 10,
      wordDrills: { words: 10, first: "perro.dog" },
      sentences: {},
      first: { words: "perro.dog" },
      topics: {},
    },
    normal: {
      words: 20,
      wordDrills: { words: 20, first: "perro.dog" },
      sentences: {},
      first: { words: "perro.dog" },
      topics: {},
    },
    hard: {
      words: 30,
      wordDrills: { words: 30, first: "perro.dog" },
      sentences: {},
      first: { words: "perro.dog" },
      topics: {},
    },
  },
  lastGame: {
    words: 1,
    wordDrills: { words: 1, first: "gato.cat" },
    sentences: {},
    first: { words: "gato.cat" },
    topics: {},
  },
};
const CARDS = [
  { itemId: "gato.cat", direction: "toTarget", answers: [], note: null },
] as const satisfies StudyCard[];
const ctx = (packId: string) => ({ params: Promise.resolve({ packId }) });
const get = (query = "") =>
  new Request(`http://localhost/api/packs/es-en/study${query}`);
const post = (body: string) =>
  new Request("http://localhost/api/packs/es-en/study/deal", {
    method: "POST",
    body,
  });
const signedIn = () => Promise.resolve("u1");
const guest = () => Promise.resolve(null);

describe("studyShelfGet", () => {
  it("answers the signed-in account's shelf in the pack, as read", async () => {
    const asked: unknown[] = [];
    const GET = studyShelfGet({
      currentUserId: signedIn,
      readStudyShelf: (userId, packId) => {
        asked.push([userId, packId]);

        return Promise.resolve(SHELF);
      },
      readFocusDeck: () => assert.fail("no deck asked for"),
    });
    const res = await GET(get(), ctx("es-en"));

    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), SHELF);
    assert.deepEqual(asked, [["u1", "es-en"]]);
    assert.equal(res.headers.get("Cache-Control"), "private, no-store");
  });

  it("answers 401 for a guest, without reading anything", async () => {
    const GET = studyShelfGet({
      currentUserId: guest,
      readStudyShelf: () => assert.fail("a guest has no shelf"),
      readFocusDeck: () => assert.fail("a guest has no deck"),
    });
    const res = await GET(get(), ctx("es-en"));

    assert.equal(res.status, 401);
    assert.equal(res.headers.get("Cache-Control"), "private, no-store");
  });

  it("answers 404 for a pack the read doesn't know", async () => {
    const GET = studyShelfGet({
      currentUserId: signedIn,
      readStudyShelf: () => Promise.resolve(null),
      readFocusDeck: () => Promise.resolve(null),
    });
    const res = await GET(get("?deck=mixed"), ctx("xx-yy"));

    assert.equal(res.status, 404);
  });

  it("adds FOCUS TODAY's deck the app asks for, read for the account in the pack (#1213)", async () => {
    const asked: unknown[] = [];
    const GET = studyShelfGet({
      currentUserId: signedIn,
      readStudyShelf: () => Promise.resolve(SHELF),
      readFocusDeck: (userId, packId, deck) => {
        asked.push([userId, packId, deck]);

        return Promise.resolve(SHELF.learning);
      },
    });
    const res = await GET(get("?deck=slow"), ctx("es-en"));

    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), { ...SHELF, focusDeck: SHELF.learning });
    assert.deepEqual(asked, [["u1", "es-en", "slow"]]);
  });

  it("answers 400 for a deck that isn't one of FOCUS TODAY's, without reading", async () => {
    const GET = studyShelfGet({
      currentUserId: signedIn,
      readStudyShelf: () => assert.fail("not a deck"),
      readFocusDeck: () => assert.fail("not a deck"),
    });
    const res = await GET(get("?deck=due"), ctx("es-en"));

    assert.equal(res.status, 400);
  });
});

describe("studyDealPost", () => {
  it("deals the cards the body asks for, in the route's pack", async () => {
    const asked: unknown[] = [];
    const POST = studyDealPost({
      currentUserId: signedIn,
      readStudyDeal: (userId, input) => {
        asked.push([userId, input]);

        return Promise.resolve(CARDS);
      },
    });
    const res = await POST(
      post(
        JSON.stringify({
          packId: "fr-en",
          set: "due",
          direction: "toBase",
          difficulty: "easy",
        }),
      ),
      ctx("es-en"),
    );

    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), CARDS);
    assert.deepEqual(asked, [
      [
        "u1",
        {
          packId: "es-en",
          set: "due",
          direction: "toBase",
          difficulty: "easy",
        },
      ],
    ]);
    assert.equal(res.headers.get("Cache-Control"), "private, no-store");
  });

  it("answers 401 for a guest, without dealing", async () => {
    const POST = studyDealPost({
      currentUserId: guest,
      readStudyDeal: () => assert.fail("a guest has no cards"),
    });
    const res = await POST(post("{}"), ctx("es-en"));

    assert.equal(res.status, 401);
  });

  it("answers 400 for a deal the read refuses", async () => {
    const POST = studyDealPost({
      currentUserId: signedIn,
      readStudyDeal: () => Promise.resolve(null),
    });
    const res = await POST(post(JSON.stringify({ set: "all" })), ctx("es-en"));

    assert.equal(res.status, 400);
  });

  for (const body of ["not json", "[]", "null", '"due"']) {
    it(`answers 400 for a body that isn't an object (${body}), without dealing`, async () => {
      const POST = studyDealPost({
        currentUserId: signedIn,
        readStudyDeal: () => assert.fail("not a deal"),
      });
      const res = await POST(post(body), ctx("es-en"));

      assert.equal(res.status, 400);
    });
  }
});
