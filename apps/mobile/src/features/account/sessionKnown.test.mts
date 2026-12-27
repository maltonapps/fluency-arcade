/**
 * Unit tests for when the splash screen may go (#1424). The states are the
 * ones Better Auth's `useSession` gives with its Expo plugin: a stored
 * session is in `data` while `isPending` stays true until the server answers.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { sessionKnown } from "./sessionKnown.ts";

const STORED = { user: { id: "demo" } };

describe("sessionKnown", () => {
  it("is known from a stored session while the server is slow to answer", () => {
    assert.equal(sessionKnown({ data: STORED, isPending: true }), true);
  });

  it("stays known when the server says the stored session has ended", () => {
    assert.equal(sessionKnown({ data: null, isPending: false }), true);
  });

  it("waits for the server with no stored session", () => {
    assert.equal(sessionKnown({ data: null, isPending: true }), false);
  });
});
