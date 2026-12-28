/**
 * Unit tests for the duels route's GET (`GET /api/duels`), with the session
 * and the read stubbed.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { duelsGet } from "./duelsGet.ts";

describe("duelsGet", () => {
  it("answers whether the signed-in account has played a game", async () => {
    const asked: string[] = [];
    const GET = duelsGet({
      currentUserId: () => Promise.resolve("u1"),
      hasPlayed: (userId) => {
        asked.push(userId);

        return Promise.resolve(true);
      },
    });
    const res = await GET(new Request("http://localhost/api"));

    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), { played: true });
    assert.deepEqual(asked, ["u1"]);
    assert.equal(res.headers.get("Cache-Control"), "private, no-store");
  });

  it("answers false for an account with no game yet", async () => {
    const GET = duelsGet({
      currentUserId: () => Promise.resolve("u1"),
      hasPlayed: () => Promise.resolve(false),
    });

    assert.deepEqual(
      await (await GET(new Request("http://localhost/api"))).json(),
      { played: false },
    );
  });

  it("answers 401 for a guest and reads nothing", async () => {
    let read = false;
    const GET = duelsGet({
      currentUserId: () => Promise.resolve(null),
      hasPlayed: () => {
        read = true;

        return Promise.resolve(false);
      },
    });

    assert.equal((await GET(new Request("http://localhost/api"))).status, 401);
    assert.equal(read, false);
  });
});
