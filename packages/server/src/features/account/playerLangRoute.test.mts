/**
 * Unit tests for I SPEAK's route (`POST /api/account/player-lang`), with
 * the session and the change stubbed.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { PLAYED_AS_HEADER } from "@fluency-arcade/core/lib/playedAsHeader";

import { playerLangPost } from "./playerLangRoute.ts";

const URL = "http://localhost/api/account/player-lang";
const post = (body: string) => new Request(URL, { method: "POST", body });

/** A route whose change saves `ko` and refuses anything else. */
const route = (userId: string | null) =>
  playerLangPost({
    currentUserId: () => Promise.resolve(userId),
    changePlayerLang: (_userId, input) => Promise.resolve(input === "ko"),
  });

describe("playerLangPost", () => {
  it("answers saved once the player language is saved", async () => {
    const res = await route("u1")(post(JSON.stringify({ lang: "ko" })));

    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), { saved: true });
  });

  it("answers not saved for a value that isn't a player language", async () => {
    const res = await route("u1")(post(JSON.stringify({ lang: "xx" })));

    assert.deepEqual(await res.json(), { saved: false });
  });

  it("changes the signed-in account's language to the body's", async () => {
    const changed: [string, unknown][] = [];
    const POST = playerLangPost({
      currentUserId: () => Promise.resolve("u1"),
      changePlayerLang: (userId, input) => {
        changed.push([userId, input]);

        return Promise.resolve(true);
      },
    });

    await POST(post(JSON.stringify({ lang: "fr" })));
    await POST(post("[]"));

    assert.deepEqual(changed, [
      ["u1", "fr"],
      ["u1", undefined],
    ]);
  });

  it("refuses a guest with 401", async () => {
    const res = await route(null)(post(JSON.stringify({ lang: "ko" })));

    assert.equal(res.status, 401);
  });

  it("refuses a body that isn't JSON with 400", async () => {
    const res = await route("u1")(post("not json"));

    assert.equal(res.status, 400);
  });

  it("refuses a change made as another account with 412, changing nothing", async () => {
    const POST = playerLangPost({
      currentUserId: () => Promise.resolve("u2"),
      changePlayerLang: () => assert.fail("not this account's language"),
    });
    const request = post(JSON.stringify({ lang: "ko" }));

    request.headers.set(PLAYED_AS_HEADER, "u1");
    assert.equal((await POST(request)).status, 412);
  });
});
