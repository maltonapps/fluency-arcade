/**
 * Unit tests for daily training's routes for the mobile app (#1463), with
 * the session and the reads stubbed.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type { TrainingView } from "@fluency-arcade/core/features/training/training";
import { PLAYED_AS_HEADER } from "@fluency-arcade/core/lib/playedAsHeader";

import {
  trainingGet,
  trainingPost,
  trainingTodayGet,
} from "./trainingRoutes.ts";

const VIEW: TrainingView = {
  day: "2026-12-28",
  open: true,
  kept: [],
  mixes: null,
};
const TODAY = { day: "2026-12-28", done: false, locked: true };
const TRAINING = { day: "2026-12-28", sets: [] };

const ctx = (packId = "es-en") => ({ params: Promise.resolve({ packId }) });
const get = () => new Request("http://localhost/api/packs/es-en/training");
const post = (body: string) =>
  new Request("http://localhost/api/packs/es-en/training", {
    method: "POST",
    body,
  });

/** A signed-in account while premium is on sale. */
const on = {
  currentUserId: () => Promise.resolve("u1"),
  onSale: () => true,
};
const never = () => assert.fail("nothing is read");

describe("the training routes", () => {
  it("answer the account's training in the route's pack, kept by no other cache", async () => {
    const asked: unknown[] = [];
    const read =
      <T,>(answer: T) =>
      (...args: unknown[]) => {
        asked.push(args);

        return Promise.resolve(answer);
      };
    const view = await trainingGet({ ...on, read: read(VIEW) })(get(), ctx());
    const today = await trainingTodayGet({ ...on, read: read(TODAY) })(
      get(),
      ctx(),
    );

    assert.deepEqual(await view.json(), VIEW);
    assert.deepEqual(await today.json(), TODAY);
    assert.deepEqual(asked, [
      ["u1", "es-en"],
      ["u1", "es-en"],
    ]);
    assert.equal(view.headers.get("Cache-Control"), "private, no-store");
    assert.equal(today.headers.get("Cache-Control"), "private, no-store");
  });

  it("start the training in the route's pack, whatever pack the body names", async () => {
    const asked: unknown[] = [];
    const POST = trainingPost({
      ...on,
      start: (userId, input) => {
        asked.push([userId, input]);

        return Promise.resolve(TRAINING);
      },
    });
    const res = await POST(post('{"level":2,"packId":"ko-en"}'), ctx());

    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), TRAINING);
    assert.deepEqual(asked, [["u1", { level: 2, packId: "es-en" }]]);
  });

  it("answer 409 when START may not play it", async () => {
    const POST = trainingPost({ ...on, start: () => Promise.resolve(null) });

    assert.equal((await POST(post('{"level":1}'), ctx())).status, 409);
  });

  it("answer 400 to a body that isn't a JSON object", async () => {
    const POST = trainingPost({ ...on, start: never });

    for (const body of ["", "null", "[1]", "2"]) {
      assert.equal((await POST(post(body), ctx())).status, 400, body);
    }
  });

  it("are not there while premium isn't on sale, nor for an unknown pack", async () => {
    const off = { ...on, onSale: () => false };
    const answers = [
      await trainingGet({ ...off, read: never })(get(), ctx()),
      await trainingTodayGet({ ...off, read: never })(get(), ctx()),
      await trainingPost({ ...off, start: never })(post("{}"), ctx()),
      await trainingGet({ ...on, read: never })(get(), ctx("xx-yy")),
      await trainingTodayGet({ ...on, read: never })(get(), ctx("xx-yy")),
      await trainingPost({ ...on, start: never })(post("{}"), ctx("xx-yy")),
    ];

    assert.deepEqual(
      answers.map((a) => a.status),
      [404, 404, 404, 404, 404, 404],
    );
  });

  it("answer 401 to a guest", async () => {
    const guest = { ...on, currentUserId: () => Promise.resolve(null) };
    const answers = [
      await trainingGet({ ...guest, read: never })(get(), ctx()),
      await trainingTodayGet({ ...guest, read: never })(get(), ctx()),
      await trainingPost({ ...guest, start: never })(post("{}"), ctx()),
    ];

    assert.deepEqual(
      answers.map((a) => a.status),
      [401, 401, 401],
    );
  });

  it("answer 412 to START pressed as another account, dealing nothing", async () => {
    const request = post('{"level":1}');

    request.headers.set(PLAYED_AS_HEADER, "u2");

    const res = await trainingPost({ ...on, start: never })(request, ctx());

    assert.equal(res.status, 412);
  });
});
