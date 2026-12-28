/**
 * Unit tests for the story route (`GET /api/packs/[packId]/story`), with the
 * session and the read stubbed.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { storyGet } from "./storyGet.ts";

const STORY = {
  cleared: { cafe: "easy" as const },
  notes: { "ko-coffee": "A loanword." },
};
const ctx = (packId: string) => ({ params: Promise.resolve({ packId }) });
const get = () => new Request("http://localhost/api/packs/ko-en/story");

describe("storyGet", () => {
  it("answers the scenes the signed-in account has cleared in the pack, and its scenes' word notes", async () => {
    const asked: unknown[] = [];
    const GET = storyGet({
      currentUserId: () => Promise.resolve("u1"),
      isPackId: () => true,
      readStory: (userId, packId) => {
        asked.push([userId, packId]);

        return Promise.resolve(STORY);
      },
    });
    const res = await GET(get(), ctx("ko-en"));

    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), STORY);
    assert.deepEqual(asked, [["u1", "ko-en"]]);
    assert.equal(res.headers.get("Cache-Control"), "private, no-store");
  });

  it("answers 401 for a guest, without reading anything", async () => {
    const GET = storyGet({
      currentUserId: () => Promise.resolve(null),
      isPackId: () => true,
      readStory: () => assert.fail("a guest keeps no story progress"),
    });
    const res = await GET(get(), ctx("ko-en"));

    assert.equal(res.status, 401);
  });

  it("answers 404 for a pack that isn't one, without reading anything", async () => {
    const GET = storyGet({
      currentUserId: () => Promise.resolve("u1"),
      isPackId: () => false,
      readStory: () => assert.fail("no story outside a pack"),
    });
    const res = await GET(get(), ctx("xx-yy"));

    assert.equal(res.status, 404);
  });
});
