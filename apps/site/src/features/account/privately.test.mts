/**
 * Unit tests for what every answer of the Worker says of caching.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { privately } from "./privately.ts";

const PRIVATE = "private, no-store";

describe("privately", () => {
  it("keeps a page, a redirect and an error out of every cache", async () => {
    for (const answer of [
      new Response("a page"),
      Response.redirect("https://play.example.com/premium"),
      new Response(null, { status: 500 }),
    ]) {
      const { status } = answer;
      const sent = privately(answer);

      assert.equal(sent.headers.get("Cache-Control"), PRIVATE);
      assert.equal(sent.status, status);
    }

    assert.equal(await privately(new Response("a page")).text(), "a page");
  });

  it("wins over what a route said, and keeps its other headers", () => {
    const { headers } = privately(
      new Response(null, {
        headers: { "Cache-Control": "public, max-age=60", "Set-Cookie": "a=b" },
      }),
    );

    assert.equal(headers.get("Cache-Control"), PRIVATE);
    assert.deepEqual(headers.getSetCookie(), ["a=b"]);
  });
});
