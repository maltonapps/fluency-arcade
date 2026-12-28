/**
 * Unit tests for the finished lessons route (`/api/packs/[packId]/lessons`),
 * with the session, the read and the write stubbed.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { lessonsGet, lessonsPost } from "./lessonsRoute.ts";

const URL = "http://localhost/api/packs/ko-en/lessons";
const ctx = (packId = "ko-en") => ({ params: Promise.resolve({ packId }) });
const post = (body: unknown) =>
  new Request(URL, {
    method: "POST",
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
const as = (userId: string | null) => ({
  currentUserId: () => Promise.resolve(userId),
  isPackId: (id: string) => id === "ko-en",
});

describe("lessonsGet", () => {
  const refusing = (userId: string | null) =>
    lessonsGet({
      ...as(userId),
      readLessonsDone: () => assert.fail("nothing is read"),
    });

  it("answers the lessons the signed-in account has done in the pack", async () => {
    const asked: unknown[] = [];
    const GET = lessonsGet({
      ...as("u1"),
      readLessonsDone: (userId, packId) => {
        asked.push([userId, packId]);

        return Promise.resolve({ food: [1, 2] });
      },
    });
    const res = await GET(new Request(URL), ctx());

    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), { done: { food: [1, 2] } });
    assert.deepEqual(asked, [["u1", "ko-en"]]);
    assert.equal(res.headers.get("Cache-Control"), "private, no-store");
  });

  it("answers 401 for a guest, without reading anything", async () => {
    const res = await refusing(null)(new Request(URL), ctx());

    assert.equal(res.status, 401);
  });

  it("answers 404 for a pack that isn't one, without reading anything", async () => {
    const res = await refusing("u1")(new Request(URL), ctx("xx-yy"));

    assert.equal(res.status, 404);
  });
});

describe("lessonsPost", () => {
  const refusing = (userId: string | null) =>
    lessonsPost({
      ...as(userId),
      writeLessonsDone: () => assert.fail("nothing is written"),
    });
  const own = { account: "u1", done: { food: [3] } };

  it("adds the lessons to the signed-in account", async () => {
    const written: unknown[] = [];
    const POST = lessonsPost({
      ...as("u1"),
      writeLessonsDone: (...args) => {
        written.push(args);

        return Promise.resolve();
      },
    });
    const res = await POST(post(own), ctx());

    assert.equal(res.status, 204);
    assert.deepEqual(written, [["u1", "ko-en", { food: [3] }]]);
  });

  it("refuses lessons done as another account with 409, and writes nothing", async () => {
    const res = await refusing("u2")(post(own), ctx());

    assert.equal(res.status, 409);
  });

  it("refuses a guest with 401", async () => {
    const res = await refusing(null)(post(own), ctx());

    assert.equal(res.status, 401);
  });

  it("answers 404 for a pack that isn't one", async () => {
    const res = await refusing("u1")(post(own), ctx("xx-yy"));

    assert.equal(res.status, 404);
  });

  it("refuses a body that isn't JSON, or doesn't read, with 400", async () => {
    for (const body of [
      "not json",
      null,
      [],
      { account: "u1" },
      { done: {} },
    ]) {
      const res = await refusing("u1")(post(body), ctx());

      assert.equal(res.status, 400, JSON.stringify(body));
    }
  });
});
