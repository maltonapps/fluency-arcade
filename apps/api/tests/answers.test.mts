/**
 * The API answers as today's site does: every request the phone app makes,
 * for a small account, a large one with premium and a visitor, sent to both
 * with the same session (#1520).
 *
 *   pnpm test:api
 */
import assert from "node:assert/strict";
import { before, describe, it } from "node:test";

import { duelsAddress } from "@fluency-arcade/core/lib/apiAddresses";
import * as schema from "@fluency-arcade/server/schema";

import {
  newPlayer,
  play,
  type Player,
  sessionToken,
  wordStrike,
} from "./players.mts";
import { requestsOf, SESSION_REQUESTS } from "./requests.mts";
import { type Answer, API, ask, inAnyOrder, SITE, testDb } from "./servers.mts";

const DAY_MS = 24 * 60 * 60 * 1_000;
const startedAt = Date.now();

/**
 * Some answers carry the time they were made, or the same time of day some
 * days earlier (Progress's points): those read the same on both, with the
 * days kept.
 */
const withoutNow = (body: string) =>
  body.replace(/\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z/g, (at) => {
    const sinceStart = Date.parse(at) - startedAt;
    const days = Math.floor(sinceStart / DAY_MS);

    return sinceStart - days * DAY_MS <= Date.now() - startedAt
      ? `<now, ${days} days>`
      : at;
  });

/** A study deal is shuffled each time, and the missed lists come in whatever order the database reads them. */
const ANY_ORDER: string[] = ["studyDealAddress", "missedAddress"];

/** A cookie's name and settings, without its value, which is signed anew each time. */
const cookieShape = (line: string) =>
  line.replace(/=[^;]*/, "").replace(/expires=[^;]+/i, "expires");

/** What a client can tell two servers apart by. */
const seen = (
  { status, headers, cookies, body }: Answer,
  { anyOrder = false } = {},
) => ({
  status,
  type: headers.get("content-type"),
  // Better Auth's account list and some refusals name none on today's site; the API always does.
  cache: headers.get("cache-control") ?? "private, no-store",
  cookies: cookies.map(cookieShape),
  body:
    anyOrder && status === 200
      ? inAnyOrder(withoutNow(body))
      : withoutNow(body),
});

/** The large account: 6,000 answers over 80 days, half of its games sent to each server. */
async function playMuch(player: Player) {
  const games = 60;

  for (let i = 0; i < games; i++) {
    const duel = wordStrike({
      rounds: 100,
      from: i * 25,
      agoMs: Math.floor(((games - i) / games) * 80 * DAY_MS),
    });
    const { status } = await ask(
      i % 2 ? API : SITE,
      { method: "POST", path: duelsAddress(), body: duel },
      player.token,
    );

    assert.equal(status, 204);
  }
}

const visitor = { id: "nobody", token: "" };
let small: Player;
let large: Player;

before(async () => {
  [small, large] = await Promise.all([newPlayer(API), newPlayer(SITE)]);

  await testDb()
    .insert(schema.premium)
    .values({
      userId: large.id,
      active: true,
      until: new Date(startedAt + 90 * DAY_MS),
      plan: "yearly",
      store: "web",
      renews: true,
      trial: "used",
      heardAt: new Date(startedAt),
    });
  await play(small.client, wordStrike({ rounds: 20, agoMs: DAY_MS }));
  await playMuch(large);
});

for (const [name, who] of [
  ["a small account", () => small],
  ["a large account", () => large],
  ["a visitor", () => visitor],
] as const) {
  describe(`${name} gets today's site's answers`, () => {
    for (const address of Object.keys(requestsOf("")) as (keyof ReturnType<
      typeof requestsOf
    >)[]) {
      it(address, async () => {
        const { id, token } = who();
        const anyOrder = ANY_ORDER.includes(address);

        for (const request of requestsOf(id)[address]) {
          const api = await ask(API, request, token);
          const site = await ask(SITE, request, token);

          assert.deepEqual(
            seen(api, { anyOrder }),
            seen(site, { anyOrder }),
            JSON.stringify(request),
          );

          if (address === "studyDealAddress" && api.status === 200) {
            assert.notEqual(api.body, "[]");
          }
        }
      });
    }

    it("Better Auth's session and account list", async () => {
      for (const request of SESSION_REQUESTS) {
        const api = await ask(API, request, who().token);
        const site = await ask(SITE, request, who().token);

        assert.deepEqual(seen(api), seen(site), request.path);
      }
    });
  });
}

it("an address the API doesn't have is an empty 404 no cache keeps", async () => {
  for (const path of ["/", "/api/nope"]) {
    const { status, body, headers } = await ask(API, { path });

    assert.deepEqual(
      [status, body, headers.get("cache-control")],
      [404, "", "private, no-store"],
      path,
    );
  }
});

describe("what the account reads is really compared", () => {
  it("the large account's Wordbook has its answers, and the visitor's is refused", async () => {
    const path = "/api/packs/ko-en/wordbook";

    assert.ok((await ask(API, { path }, large.token)).body.length > 100_000);
    assert.equal((await ask(API, { path })).status, 401);
  });

  it("a session copied into a cookie reads the same as one looked up", async () => {
    const path = duelsAddress();
    const { client } = small;

    assert.notEqual(client.cookie, sessionToken(client));
    assert.deepEqual(
      seen(await ask(API, { path }, client.cookie)),
      seen(await ask(API, { path }, small.token)),
    );
  });
});
