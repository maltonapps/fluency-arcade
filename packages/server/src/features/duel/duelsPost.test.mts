/**
 * Unit tests for the duels route (`POST /api/duels`), with the session and
 * the word history write stubbed.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { PLAYED_AS_HEADER } from "@fluency-arcade/core/lib/playedAsHeader";

import { duelsPost } from "./duelsPost.ts";

const post = (body: string) =>
  new Request("http://localhost/api/duels", { method: "POST", body });

describe("duelsPost", () => {
  it("writes the signed-in account's duel as sent", async () => {
    const written: unknown[] = [];
    const POST = duelsPost({
      currentUserId: () => Promise.resolve("u1"),
      writeDuel: (userId, input) => {
        written.push([userId, input]);

        return Promise.resolve(["wordbook", "daily"]);
      },
    });
    const res = await POST(post('{"id":"d1","rounds":[]}'));

    assert.equal(res.status, 204);
    assert.deepEqual(written, [["u1", { id: "d1", rounds: [] }]]);
  });

  it("answers 401 for a guest and writes nothing", async () => {
    let wrote = false;
    const POST = duelsPost({
      currentUserId: () => Promise.resolve(null),
      writeDuel: () => {
        wrote = true;

        return Promise.resolve([]);
      },
    });
    const res = await POST(post("{}"));

    assert.equal(res.status, 401);
    assert.equal(wrote, false);
  });

  it("answers 400 for a body that isn't JSON and writes nothing", async () => {
    let wrote = false;
    const POST = duelsPost({
      currentUserId: () => Promise.resolve("u1"),
      writeDuel: () => {
        wrote = true;

        return Promise.resolve([]);
      },
    });
    const res = await POST(post("not json"));

    assert.equal(res.status, 400);
    assert.equal(wrote, false);
  });

  it("answers 204 for a duel the write didn't keep (sent twice, or refused), as the server action does", async () => {
    const POST = duelsPost({
      currentUserId: () => Promise.resolve("u1"),
      writeDuel: () => Promise.resolve([]),
    });
    const res = await POST(post("{}"));

    assert.equal(res.status, 204);
  });

  it("answers 412 for a duel played as another account and writes nothing", async () => {
    const POST = duelsPost({
      currentUserId: () => Promise.resolve("u2"),
      writeDuel: () => assert.fail("not this account's duel"),
    });
    const request = post("{}");

    request.headers.set(PLAYED_AS_HEADER, "u1");
    assert.equal((await POST(request)).status, 412);
  });
});
