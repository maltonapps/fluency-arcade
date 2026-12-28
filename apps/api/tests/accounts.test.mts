/**
 * Two accounts and a visitor ask the API at the same time, over and over:
 * each gets their own answer, never another's (#1520).
 *
 *   pnpm test:api
 */
import assert from "node:assert/strict";
import { before, describe, it } from "node:test";

import * as addresses from "@fluency-arcade/core/lib/apiAddresses";

import { newPlayer, PACK_ID, play, wordStrike } from "./players.mts";
import { API, ask, inAnyOrder } from "./servers.mts";

const TIMES = 10;
const AT_ONCE = 24;

const PATHS = [
  "/api/auth/get-session",
  "/api/auth/list-accounts",
  addresses.duelsAddress(),
  addresses.premiumAddress(),
  addresses.bestAddress(PACK_ID, "word-strike"),
  addresses.dueAddress(PACK_ID),
  addresses.lessonsAddress(PACK_ID),
  addresses.missedAddress(PACK_ID, ["toTarget"]),
  addresses.progressAddress(PACK_ID, "all"),
  addresses.studyAddress(PACK_ID, null),
  addresses.wordbookAddress(PACK_ID),
];

/** `id` is null for the visitor. */
type Asker = { name: string; id: string | null; cookie: string };

const askers: Asker[] = [{ name: "a visitor", id: null, cookie: "" }];

before(async () => {
  for (const [name, games] of [
    ["the first account", 1],
    ["the second account", 5],
  ] as const) {
    const { id, client, token } = await newPlayer(API);

    for (let i = 0; i < games; i++) {
      await play(client, wordStrike({ rounds: 20, from: games * 40 + i }));
    }

    await client.send("PUT", addresses.bestAddress(PACK_ID, "word-strike"), {
      score: games * 100,
    });
    askers.push(
      { name, id, cookie: client.cookie },
      { name: `${name}, by its session alone`, id, cookie: token },
    );
  }
});

/** The answer without the times that move between two requests, or the order of its lists: whose it is matters here. */
async function answer(asker: Asker, path: string) {
  const { status, headers, body } = await ask(API, { path }, asker.cookie);
  const timeless = body.replace(/\d{4}-\d\d-\d\dT[\d:.]+Z/g, "<time>");

  return {
    status,
    cache: headers.get("cache-control"),
    body: status === 200 ? inAnyOrder(timeless) : timeless,
  };
}

describe("mixed requests in flight together", () => {
  it("each get the asker's own answer, which no cache may keep", async () => {
    const own = new Map<string, Awaited<ReturnType<typeof answer>>>();

    for (const asker of askers) {
      for (const path of PATHS) {
        own.set(`${asker.name} ${path}`, await answer(asker, path));
      }
    }

    const differ = PATHS.filter(
      (path) =>
        own.get(`the first account ${path}`)?.body !==
        own.get(`the second account ${path}`)?.body,
    );

    assert.ok(differ.length >= 7, `only ${differ.join(", ")} tell them apart`);

    // Neighbours in the queue are different askers, and the paths shift each time round.
    const queue = Array.from({ length: TIMES * PATHS.length }, (_, i) =>
      askers.map((asker, j) => ({
        asker,
        path: PATHS[(i + j) % PATHS.length] ?? "",
      })),
    ).flat();
    const others = (asker: Asker) =>
      askers.flatMap(({ id }) => (id && id !== asker.id ? [id] : []));

    async function work() {
      for (let job = queue.pop(); job; job = queue.pop()) {
        const { asker, path } = job;
        const got = await answer(asker, path);
        const label = `${asker.name} ${path}`;

        assert.deepEqual(got, own.get(label), label);
        assert.match(got.cache ?? "", /no-store/, label);
        assert.ok(!others(asker).some((id) => got.body.includes(id)), label);
      }
    }

    await Promise.all(Array.from({ length: AT_ONCE }, work));
  });
});
