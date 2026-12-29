/**
 * Unit tests for whose game a save is: the session's account, only when the
 * game was played as it, or for the API when it doesn't say.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { PLAYED_AS_HEADER } from "@fluency-arcade/core/lib/playedAsHeader";

import { playedAs, saverOf } from "./playedAs.ts";

describe("playedAs", () => {
  it("is the session's account for a game played as it", () => {
    assert.equal(playedAs("ana", "ana"), "ana");
  });

  it("is nobody once another account has signed in since", () => {
    assert.equal(playedAs("ben", "ana"), null);
  });

  it("is nobody once signed out", () => {
    assert.equal(playedAs(null, "ana"), null);
  });

  it("is nobody for a game that names no account", () => {
    assert.equal(playedAs("ana", undefined), null);
    assert.equal(playedAs(null, null), null);
  });
});

describe("saverOf", () => {
  /** Who a save is for with `session` signed in, sent with these headers. */
  const saver = (session: string | null, headers: Record<string, string>) =>
    saverOf(
      () => Promise.resolve(session),
      new Request("http://localhost/api/duels", { method: "POST", headers }),
    );
  const status = async (answer: ReturnType<typeof saver>) => {
    const refused = await answer;

    assert.ok(refused instanceof Response);

    return refused.status;
  };

  it("is the session's account for a save made as it", async () => {
    assert.equal(await saver("ana", { [PLAYED_AS_HEADER]: "ana" }), "ana");
  });

  it("is the session's account for a save that names none, as installed apps send it", async () => {
    assert.equal(await saver("ana", {}), "ana");
  });

  it("refuses a save made as another account, and says why", async () => {
    const refused = await saver("ben", { [PLAYED_AS_HEADER]: "ana" });

    assert.ok(refused instanceof Response);
    assert.equal(refused.status, 412);
    assert.deepEqual(await refused.json(), { reason: "another-account" });
  });

  it("refuses a save that names an empty account", async () => {
    assert.equal(await status(saver("ana", { [PLAYED_AS_HEADER]: "" })), 412);
  });

  it("refuses a guest with 401, named or not", async () => {
    assert.equal(await status(saver(null, {})), 401);
    assert.equal(await status(saver(null, { [PLAYED_AS_HEADER]: "ana" })), 401);
  });
});
