/**
 * Unit tests for a word's own page's read, against an API that answers by
 * cookie: whose answers it gets, what a free account gets instead, and how
 * an unknown word differs from a failed read.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it, mock } from "node:test";

import { accountApi } from "../account/accountApi.ts";
import { readWordPage } from "./wordPageRead.ts";

const FIRST = "2026-12-18T09:00:00.000Z";
const LAST = "2026-12-20T09:00:00.000Z";
const NOW = "2026-12-21T09:00:00.000Z";

const answer = (at: string, answerMs: number) => ({
  at,
  minigame: "word-strike",
  direction: "toBase",
  outcome: "correct",
  answerMs,
});

/** The word stats route's answer, the newest round first. */
const stats = (answerMs: number) => ({
  rightInARow: 1,
  recall: 0.8,
  right: 9,
  total: 14,
  firstSeenAt: FIRST,
  label: "learning",
  answers: [answer(LAST, answerMs), answer(FIRST, answerMs)],
  lanes: { at: NOW, firstDay: FIRST, games: [] },
});

/** What the API sends each account. */
const ANSWERS: Record<string, () => Response> = {
  ann: () => Response.json(stats(1111)),
  bob: () => Response.json(stats(2222)),
  free: () =>
    Response.json({ ...stats(3333), answers: [], locked: { games: [] } }),
  typist: () => Response.json({ ...stats(4444), label: null }),
  stranger: () => new Response(null, { status: 404 }),
  broken: () => new Response(null, { status: 500 }),
  odd: () => Response.json({ nope: true }),
};

let asked = 0;
let logged = 0;

beforeEach(() => {
  asked = 0;
  logged = 0;
  mock.method(console, "error", () => {
    logged += 1;
  });
  mock.method(globalThis, "fetch", async (_: URL, init: RequestInit) => {
    const name = new Headers(init.headers).get("cookie")?.split("=").at(1);

    asked += 1;
    // The first asked answers last, so two pages' answers cross.
    await new Promise((done) => setTimeout(done, 20 / asked));

    return ANSWERS[name ?? ""]();
  });
});

afterEach(() => {
  mock.restoreAll();
});

const pageOf = (name: string) =>
  readWordPage(
    accountApi(
      new Request("https://site.example.com/wordbook/words/x", {
        headers: { cookie: `better-auth.session_token=${name}` },
      }),
      "https://api.example.com",
    ),
    "ko-en",
    "x",
  );

describe("readWordPage", () => {
  it("gives two players who ask at once each their own answers, newest first, as of when they were read", async () => {
    const pages = await Promise.all([pageOf("ann"), pageOf("bob")]);

    for (const [i, time] of [1111, 2222].entries()) {
      const page = pages[i];

      assert.ok(typeof page === "object");
      assert.deepEqual(
        page.rounds.map((r) => [r.at.toISOString(), r.answerMs]),
        [
          [LAST, time],
          [FIRST, time],
        ],
      );
      assert.equal(page.lastAt.toISOString(), LAST);
      assert.equal(page.at.toISOString(), NOW);
      assert.deepEqual(
        [page.right, page.total, page.label],
        [9, 14, "learning"],
      );
    }
  });

  it("is locked for a free account", async () => {
    assert.equal(await pageOf("free"), "locked");
  });

  it("is unknown for a word the player never answered, or only typed in Typing race, with nothing logged", async () => {
    assert.equal(await pageOf("stranger"), "unknown");
    assert.equal(await pageOf("typist"), "unknown");
    assert.equal(logged, 0);
  });

  it("is failed, and logged, when the API fails or its answer doesn't read", async () => {
    assert.equal(await pageOf("broken"), "failed");
    assert.equal(await pageOf("odd"), "failed");
    assert.equal(logged, 2);
  });
});
