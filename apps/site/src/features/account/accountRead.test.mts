/**
 * Unit tests for what the account page and the account menu read.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type { AccountRead } from "./accountApi.ts";
import { readAccount } from "./accountRead.ts";
import { readMenuStats } from "./menuStatsRead.ts";

/** An API whose addresses answer `answers`, by the start of each; any other fails. */
const api =
  (answers: Record<string, unknown>): AccountRead =>
  (address, parse) => {
    const found = Object.entries(answers).find(([a]) => address.startsWith(a));
    const answer = found && parse(found[1]);

    return answer == null
      ? Promise.reject(new Error(address))
      : Promise.resolve(answer);
  };

const user = {
  id: "u1",
  name: "Player",
  username: "Player1234",
  email: "a@b.invalid",
};
const SESSION =
  "/api/auth/get-session?disableRefresh=true&disableCookieCache=true";
const METHODS = "/api/auth/list-accounts";

describe("readAccount", () => {
  it("is the username, the email and the linked methods, a provider no longer offered left out", async () => {
    assert.deepEqual(
      await readAccount(
        api({
          [SESSION]: { user },
          [METHODS]: [
            { id: "1", providerId: "credential" },
            { id: "2", providerId: "github" },
            { id: "3", providerId: "google" },
          ],
        }),
      ),
      {
        id: "u1",
        username: "Player1234",
        email: "a@b.invalid",
        methods: ["google", "credential"],
      },
    );
  });

  it("goes by the account's name when it has no username yet", async () => {
    const { username } = await readAccount(
      api({ [SESSION]: { user: { ...user, username: null } }, [METHODS]: [] }),
    );

    assert.equal(username, "Player");
  });

  it("fails when either read does, or nobody is signed in", async () => {
    await assert.rejects(readAccount(api({ [SESSION]: { user } })));
    await assert.rejects(readAccount(api({ [METHODS]: [] })));
    await assert.rejects(readAccount(api({ [SESSION]: null, [METHODS]: [] })));
  });
});

describe("readMenuStats", () => {
  const book = {
    "/api/packs/ko-en/wordbook": {
      missed: 3,
      boards: { weeks: [], today: null },
      book: { groups: [], total: 0, at: "2026-01-01T00:00:00.000Z" },
    },
  };
  const daily = {
    "/api/packs/ko-en/daily": { doneToday: true, streak: 4, day: "2026-01-01" },
  };

  it("leaves out only the figure whose read failed", async (t) => {
    t.mock.method(console, "error", () => {});

    assert.equal((await readMenuStats(api(daily), "ko-en")).missedCount, null);
    assert.equal((await readMenuStats(api(daily), "ko-en")).daily?.streak, 4);
    assert.equal((await readMenuStats(api(book), "ko-en")).daily, null);
  });
});
