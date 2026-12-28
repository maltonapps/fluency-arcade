/**
 * Unit tests for signing out: what the account read is gone from the phone
 * before the server is asked, whatever it answers.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { signOut } from "./signOut.ts";

const ANSWERS = [
  ["done", () => Promise.resolve({ error: null }), true],
  ["refused", () => Promise.resolve({ error: { status: 500 } }), false],
  ["no connection", () => Promise.reject(new Error("offline")), false],
] as const;

describe("signing out", () => {
  for (const [name, answer, done] of ANSWERS) {
    it(`removes the account's reads before asking the server: ${name}`, async () => {
      const steps: string[] = [];

      const result = await signOut(
        async () => {
          await new Promise((resolve) => setImmediate(resolve));
          steps.push("dropped");
        },
        () => {
          steps.push("asked");

          return answer();
        },
      );

      assert.deepEqual(steps, ["dropped", "asked"]);
      assert.equal(result, done);
    });
  }
});
