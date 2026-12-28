/**
 * Unit tests for the premium route (`GET /api/account/premium`), with the
 * session and the read stubbed.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { premiumGet } from "./premiumGet.ts";

describe("premiumGet", () => {
  it("answers the signed-in account's own premium, kept by no other cache", async () => {
    const GET = premiumGet({
      currentUserId: () => Promise.resolve("u1"),
      readPremium: (userId) =>
        Promise.resolve({ onSale: true, premium: userId === "u1" }),
    });
    const res = await GET(new Request("http://localhost/api"));

    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), { onSale: true, premium: true });
    assert.equal(res.headers.get("Cache-Control"), "private, no-store");
  });

  it("answers 401 for a guest, without reading any premium", async () => {
    const GET = premiumGet({
      currentUserId: () => Promise.resolve(null),
      readPremium: () => assert.fail("a guest has no premium"),
    });
    const res = await GET(new Request("http://localhost/api"));

    assert.equal(res.status, 401);
  });
});
