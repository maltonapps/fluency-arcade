/**
 * Unit tests for the gallery route (`GET /api/packs/[packId]/gallery`), with
 * the session and the read stubbed.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { galleryFromJson } from "@fluency-arcade/core/features/gallery/galleryJson";
import type { GalleryTopic } from "@fluency-arcade/core/features/gallery/galleryTopics";

import { galleryGet } from "./galleryGet.ts";

const TOPICS: Record<string, GalleryTopic[]> = {
  ann: [{ topic: "food", words: 40, met: 12, painted: 3 }],
  bob: [{ topic: "food", words: 40, met: 1, painted: 0 }],
};

const GET = galleryGet({
  currentUserId: (request) => Promise.resolve(request.headers.get("x-player")),
  readGallery: (userId, packId) =>
    Promise.resolve(packId === "ko-en" ? TOPICS[userId] : null),
});

const ask = (player: string | null, packId = "ko-en") =>
  GET(
    new Request("https://example.com", {
      headers: player ? { "x-player": player } : {},
    }),
    { params: Promise.resolve({ packId }) },
  );

describe("the gallery route", () => {
  it("answers each of two players who ask at once with their own topics", async () => {
    const answers = await Promise.all([ask("ann"), ask("bob")]);

    assert.deepEqual(
      await Promise.all(
        answers.map(async (a) => galleryFromJson(await a.json())),
      ),
      [TOPICS.ann, TOPICS.bob],
    );
  });

  it("refuses a guest and doesn't know another pack, and no answer is kept by a cache", async () => {
    const answers = await Promise.all([
      ask("ann"),
      ask(null),
      ask("ann", "nope"),
    ]);

    assert.deepEqual(
      answers.map((a) => a.status),
      [200, 401, 404],
    );

    for (const answer of answers) {
      assert.equal(answer.headers.get("cache-control"), "private, no-store");
    }
  });
});
