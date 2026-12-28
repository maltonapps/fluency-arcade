/**
 * Unit tests for the Wordbook's reads, against an API that answers by cookie:
 * whose words a page gets, that no answer time leaves with them, and what a
 * failed read leaves.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { after, before, beforeEach, describe, it, mock } from "node:test";

import { loadPack } from "@fluency-arcade/core/packs/index";

import { accountApi } from "../account/accountApi.ts";
import { readWordbook, readWordStats } from "./wordbookReads.ts";

const pack = await loadPack("ko-en");
const [annWord, bobWord] = pack.words.map((w) => w.id);
const phrase = pack.phrases[0].id;
const DAY = "2026-12-20T09:00:00.000Z";

/** An answer time as the API may send it; no other number in its answers looks like it. */
const TIME_MS = 98_765;

/** Two accounts told apart by the word each has met. */
const ACCOUNTS: Record<string, string> = {
  "better-auth.session_token=ann": annWord,
  "better-auth.session_token=bob": bobWord,
};

const cookieOf = (name: "ann" | "bob") => `better-auth.session_token=${name}`;

/** What the API was asked, as `<cookie> <address>`. */
let asked: string[] = [];
/** The part of an address whose read fails. */
let failing: string | null = null;

const entry = (itemId: string) => ({
  itemId,
  label: { label: "learning", due: DAY },
  right: 3,
  misses: 2,
  timeouts: 1,
  averageMs: TIME_MS,
  firstSeenAt: DAY,
  lastMissedAt: DAY,
  lastAt: DAY,
  nextDue: DAY,
  studied: false,
  kinds: [{ kind: "toTarget", right: 3, wrong: 1, timeouts: 1, run: 1 }],
});

const wordbook = (word: string) => ({
  book: {
    at: DAY,
    counts: { due: 0, learning: 2, new: 0, solid: 0 },
    tomorrow: 1,
    whole: true,
    groups: {
      due: [],
      learning: [entry(word), entry(phrase)],
      new: [],
      solid: [],
    },
  },
  boards: {
    weeks: [],
    today: { due: [], answerMs: TIME_MS, trouble: [], weakTopic: null },
  },
  missed: 1,
});

const stats = (word: string) => ({
  rightInARow: 1,
  recall: 80,
  right: word === annWord ? 11 : 22,
  total: 30,
  firstSeenAt: DAY,
  label: "learning",
  answers: [],
  lanes: { at: DAY, firstDay: DAY, games: [] },
});

const api = createServer((request, response) => {
  const { cookie = "" } = request.headers;
  const path = request.url ?? "";
  const word = ACCOUNTS[cookie];

  asked.push(`${cookie} ${path}`);

  // The first asked answers last, so two pages' answers cross.
  setTimeout(
    () => {
      if (!word) {
        response.writeHead(401).end();
      } else if (failing && path.includes(failing)) {
        response.writeHead(500).end();
      } else {
        response.end(
          JSON.stringify(
            path.endsWith("/stats") ? stats(word) : wordbook(word),
          ),
        );
      }
    },
    Math.max(0, 30 - asked.length),
  );
});
let apiUrl = "";

const readAs = (cookie: string) =>
  accountApi(
    new Request("https://site.example.com/wordbook", { headers: { cookie } }),
    apiUrl,
  );

before(async () => {
  await new Promise<void>((done) => {
    api.listen(0, "127.0.0.1", done);
  });
  apiUrl = `http://127.0.0.1:${String((api.address() as AddressInfo).port)}`;
  mock.method(console, "error", () => undefined);
});

after(() => {
  api.close();
});

beforeEach(() => {
  asked = [];
  failing = null;
});

const idsOf = (page: Awaited<ReturnType<typeof readWordbook>>) =>
  page === "failed" ? page : page.book.groups.learning.map((e) => e.itemId);

describe("readWordbook", () => {
  it("gives two players who ask at once each their own words and opened row", async () => {
    const [ann, bob] = await Promise.all([
      readWordbook(readAs(cookieOf("ann")), pack.meta.id, annWord),
      readWordbook(readAs(cookieOf("bob")), pack.meta.id, bobWord),
    ]);

    assert.deepEqual(idsOf(ann), [annWord, phrase]);
    assert.deepEqual(idsOf(bob), [bobWord, phrase]);
    assert.ok(ann !== "failed" && bob !== "failed");
    assert.ok(ann.opened?.detail && ann.opened.detail !== "failed");
    assert.ok(bob.opened?.detail && bob.opened.detail !== "failed");
    assert.equal(ann.opened.detail.right, 11);
    assert.equal(bob.opened.detail.right, 22);
  });

  it("sends every item of both kinds, with no answer time or too-slow count in any part", async () => {
    const page = await readWordbook(
      readAs(cookieOf("ann")),
      pack.meta.id,
      null,
    );

    assert.ok(page !== "failed");
    assert.equal(page.book.whole, true);
    assert.equal(JSON.stringify(page).includes(String(TIME_MS)), false);

    for (const { averageMs, timeouts, kinds } of page.book.groups.learning) {
      assert.equal(averageMs, null);
      assert.equal(timeouts, 0);
      assert.deepEqual(
        kinds.map((k) => [k.wrong, k.timeouts]),
        [[2, 0]],
      );
    }

    assert.deepEqual(page.boards, { weeks: [], due: [] });
  });

  it("reads a row's stats only for an item the course has", async () => {
    for (const open of [null, "no-such-word"]) {
      const page = await readWordbook(
        readAs(cookieOf("ann")),
        pack.meta.id,
        open,
      );

      assert.ok(page !== "failed");
      assert.equal(page.opened, null);
    }

    assert.equal(
      asked.some((a) => a.endsWith("/stats")),
      false,
    );
  });

  it("fails as one when the words can't be read, and keeps them when only the row's stats can't", async () => {
    failing = "/wordbook";
    assert.equal(
      await readWordbook(readAs(cookieOf("ann")), pack.meta.id, annWord),
      "failed",
    );

    failing = "/stats";

    const page = await readWordbook(
      readAs(cookieOf("ann")),
      pack.meta.id,
      annWord,
    );

    assert.deepEqual(idsOf(page), [annWord, phrase]);
    assert.ok(page !== "failed");
    assert.deepEqual(page.opened, { itemId: annWord, detail: "failed" });
  });
});

describe("readWordStats", () => {
  it("is failed for a visitor who isn't signed in", async () => {
    assert.equal(
      await readWordStats(readAs(""), pack.meta.id, annWord),
      "failed",
    );
  });
});
