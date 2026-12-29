/**
 * Unit tests for deleting the account: what the phone holds of it goes only
 * once the server has deleted it, and a refusal says why.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { deleteAccount } from "./deleteAccount.ts";

const ANSWERS = [
  ["done", () => Promise.resolve({ error: null }), null, 1],
  [
    "refused, signed in too long ago",
    () => Promise.resolve({ error: { code: "SESSION_EXPIRED" } }),
    "signInAgain",
    0,
  ],
  ["refused", () => Promise.resolve({ error: {} }), "failed", 0],
  ["no connection", () => Promise.reject(new Error("offline")), "failed", 0],
] as const;

describe("deleting the account", () => {
  for (const [name, answer, failure, forgotten] of ANSWERS) {
    it(`${forgotten ? "forgets" : "keeps"} what the phone holds of it: ${name}`, async () => {
      let forgets = 0;

      const result = await deleteAccount(answer, () => {
        forgets += 1;

        return Promise.resolve();
      });

      assert.equal(result, failure);
      assert.equal(forgets, forgotten);
    });
  }
});
