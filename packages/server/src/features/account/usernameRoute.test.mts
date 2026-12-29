/**
 * Unit tests for the username route (`POST /api/account/username`), with
 * the session and the change stubbed.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { PLAYED_AS_HEADER } from "@fluency-arcade/core/lib/playedAsHeader";

import { usernamePost } from "./usernameRoute.ts";

const URL = "http://localhost/api/account/username";
const post = (body: string) => new Request(URL, { method: "POST", body });

/** A route whose change refuses `Taken` and saves anything else. */
const route = (userId: string | null) =>
  usernamePost({
    currentUserId: () => Promise.resolve(userId),
    changeUsername: (_userId, input) =>
      Promise.resolve(input === "Taken" ? "taken" : null),
  });

describe("usernamePost", () => {
  it("answers null once the username is saved", async () => {
    const res = await route("u1")(post(JSON.stringify({ username: "Free" })));

    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), { failure: null });
  });

  it("answers why a username wasn't saved", async () => {
    const res = await route("u1")(post(JSON.stringify({ username: "Taken" })));

    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), { failure: "taken" });
  });

  it("changes the signed-in account's username to the body's", async () => {
    const changed: [string, unknown][] = [];
    const POST = usernamePost({
      currentUserId: () => Promise.resolve("u1"),
      changeUsername: (userId, input) => {
        changed.push([userId, input]);

        return Promise.resolve(null);
      },
    });

    await POST(post(JSON.stringify({ username: "Free" })));

    assert.deepEqual(changed, [["u1", "Free"]]);
  });

  it("refuses a guest with 401, changing nothing", async () => {
    const res = await route(null)(post(JSON.stringify({ username: "Free" })));

    assert.equal(res.status, 401);
  });

  it("refuses a body that isn't JSON with 400", async () => {
    const res = await route("u1")(post("not json"));

    assert.equal(res.status, 400);
  });

  it("checks a body with no username as no name at all", async () => {
    const tried: unknown[] = [];
    const POST = usernamePost({
      currentUserId: () => Promise.resolve("u1"),
      changeUsername: (_userId, input) => {
        tried.push(input);

        return Promise.resolve("short");
      },
    });

    const res = await POST(post("[]"));

    assert.deepEqual(await res.json(), { failure: "short" });
    assert.deepEqual(tried, [undefined]);
  });

  it("refuses a change made as another account with 412, changing nothing", async () => {
    const POST = usernamePost({
      currentUserId: () => Promise.resolve("u2"),
      changeUsername: () => assert.fail("not this account's username"),
    });
    const request = post(JSON.stringify({ username: "Free" }));

    request.headers.set(PLAYED_AS_HEADER, "u1");
    assert.equal((await POST(request)).status, 412);
  });
});
