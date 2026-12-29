/**
 * Unit tests for the Progress page's reads, against an API that answers by
 * cookie: whose data a page gets, what a free account is asked for and shown,
 * and what one failed read leaves of the page.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { after, before, beforeEach, describe, it, mock } from "node:test";

import { loadPack } from "@fluency-arcade/core/packs/index";

import { accountApi, readPlayer } from "../account/accountApi.ts";
import { readProgressPage } from "./progressReads.ts";

const pack = await loadPack("ko-en");
const figures = { right: 0.5, speedMs: null, tooSlow: null };

/** Two accounts told apart by how many items they know and which word troubles them. */
const ACCOUNTS: Record<string, { name: string; solid: number; word: string }> =
  {
    "better-auth.session_token=ann": {
      name: "Ann",
      solid: 11,
      word: pack.words[0].id,
    },
    "better-auth.session_token=bob": {
      name: "Bob",
      solid: 22,
      word: pack.words[1].id,
    },
  };

/** What the API was asked, as `<cookie> <address>`. */
let asked: string[] = [];
/** The part of an address whose read fails. */
let failing: string | null = null;
let premium = { onSale: false, premium: false };
let locked = false;

function answer(
  path: string,
  { name, solid, word }: (typeof ACCOUNTS)[string],
) {
  if (path.startsWith("/api/auth/get-session")) {
    return { session: {}, user: { id: name, name } };
  }

  if (path === "/api/account/premium") {
    return premium;
  }

  if (path.endsWith("/wordbook")) {
    const trouble = [{ itemId: word, right: 1, total: 5, missedLast: 3 }];

    return {
      boards: {
        weeks: [],
        today: { due: [], answerMs: 5000, trouble, weakTopic: null },
      },
    };
  }

  const series = {
    since: "2026-12-01T00:00:00.000Z",
    firstWeek: false,
    points: [],
    solid,
    solidChange: null,
    window: figures,
    before: null,
  };

  return path.includes("/breakdown")
    ? [{ by: "skill", key: "noun", series, week: null, words: 9, label: null }]
    : { series, coverage: [], ...(locked && { locked }) };
}

const api = createServer((request, response) => {
  const { cookie = "", ...headers } = request.headers;
  const path = request.url ?? "";

  asked.push(`${cookie} ${path}`);
  assert.equal(headers["x-private"], undefined);

  // The first asked answers last, so two pages' answers cross.
  setTimeout(
    () => {
      if (failing && path.includes(failing)) {
        response.writeHead(500).end();
      } else if (!(cookie in ACCOUNTS)) {
        response
          .writeHead(path.startsWith("/api/auth/") ? 200 : 401)
          .end("null");
      } else {
        response.end(JSON.stringify(answer(path, ACCOUNTS[cookie])));
      }
    },
    Math.max(0, 30 - asked.length),
  );
});
let apiUrl = "";

before(async () => {
  await new Promise<void>((done) => {
    api.listen(0, "127.0.0.1", done);
  });
  apiUrl = `http://127.0.0.1:${String((api.address() as AddressInfo).port)}`;
});
after(() => api.close());

beforeEach(() => {
  asked = [];
  failing = null;
  premium = { onSale: false, premium: false };
  locked = false;
  mock.method(console, "error", () => undefined);
});

/** The API as the visitor with `cookie` reads it. */
const as = (cookie: string) =>
  accountApi(
    new Request("https://site.example/wordbook/progress", {
      headers: { cookie, "x-private": "stays here" },
    }),
    apiUrl,
  );

/** A visitor's whole page: who they are, and every part once read. */
async function open(cookie: string, params: Record<string, string> = {}) {
  const read = as(cookie);
  const player = await readPlayer(read);

  assert.ok(player);

  const page = await readProgressPage(read, {
    packId: "ko-en",
    free: player.free,
    params,
  });

  assert.ok(page !== "premium");

  const [progress, found, rows] = await Promise.all([
    page.progress,
    page.found,
    page.rows,
  ]);

  return { name: player.name, page, progress, found, rows };
}

describe("two accounts at once", () => {
  it("each get their own name, figures, findings and breakdown", async () => {
    const cookies = Object.keys(ACCOUNTS);
    const visits = [...cookies, ...cookies, ...cookies];
    const pages = await Promise.all(visits.map((cookie) => open(cookie)));

    pages.forEach(({ name, progress, found, rows }, i) => {
      const own = ACCOUNTS[visits[i]];

      assert.equal(name, own.name);
      assert.ok(progress !== "failed" && rows !== "failed");
      assert.equal(progress.series.solid, own.solid);
      assert.deepEqual(
        found?.pack.items.map((item) => item.id),
        [own.word],
      );
      assert.equal(
        rows?.find((r) => r.key === "noun")?.series?.solid,
        own.solid,
      );
    });
  });
});

describe("a visitor who isn't signed in", () => {
  it("is nobody, though the API refuses them the rest", async () => {
    assert.equal(await readPlayer(as("other=1")), null);
  });

  it("is an error, not a guest, when the session or premium can't be read", async () => {
    for (const part of ["get-session", "/premium"]) {
      failing = part;
      await assert.rejects(readPlayer(as("better-auth.session_token=ann")));
    }
  });
});

describe("premium on sale", () => {
  beforeEach(() => {
    premium = { onSale: true, premium: false };
  });

  it("never asks for a locked account's breakdown", async () => {
    locked = true;

    const { page, rows } = await open("better-auth.session_token=ann");

    assert.equal(page.locked, true);
    assert.equal(rows, null);
    assert.ok(!asked.some((a) => a.includes("/breakdown")));
  });

  it("sends an address that names a locked part to the premium screen", async () => {
    locked = true;

    for (const params of [
      { window: "3m" },
      { by: "topic" },
      { by: "game" },
    ] as Record<string, string>[]) {
      assert.equal(
        await readProgressPage(as("better-auth.session_token=ann"), {
          packId: "ko-en",
          free: true,
          params,
        }),
        "premium",
      );
    }
  });

  it("locks nothing for a free account that hasn't played, or one with premium", async () => {
    assert.equal(
      (await open("better-auth.session_token=ann")).page.locked,
      false,
    );

    premium = { onSale: true, premium: true };
    assert.equal(
      (await open("better-auth.session_token=ann", { window: "3m" })).page
        .locked,
      false,
    );
  });

  it("shows a free account's stats locked, not empty, while the figures can't be read", async () => {
    failing = "/progress?";
    locked = true;

    const { page, progress, rows } = await open(
      "better-auth.session_token=ann",
    );

    assert.deepEqual([page.locked, progress, rows], [true, "failed", null]);
  });
});

describe("a failed read", () => {
  it("of the figures never sends a free account to the premium screen, as nothing says it is locked", async () => {
    premium = { onSale: true, premium: false };
    failing = "/progress?";

    const { page, progress } = await open("better-auth.session_token=ann", {
      window: "3m",
    });

    assert.deepEqual([page.locked, progress], [true, "failed"]);
  });

  it("fails only its own part", async () => {
    failing = "/progress?";
    let page = await open("better-auth.session_token=ann");

    assert.equal(page.progress, "failed");
    assert.ok(page.found && page.rows !== "failed");

    failing = "/breakdown";
    page = await open("better-auth.session_token=ann");
    assert.equal(page.rows, "failed");
    assert.ok(page.found && page.progress !== "failed");

    failing = "/wordbook";
    page = await open("better-auth.session_token=ann");
    assert.equal(page.found, null);
    assert.ok(page.progress !== "failed" && page.rows !== "failed");
  });
});
