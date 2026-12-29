/**
 * A duel sent to the API is saved whole or not at all, and once however
 * often it is sent (#1520). A save is only ever for the account it was made
 * as (#1532).
 *
 *   pnpm test:api
 */
import assert from "node:assert/strict";
import { before, describe, it } from "node:test";

import type { DuelRecord } from "@fluency-arcade/core/features/duel/duelSchema";
import {
  bestAddress,
  duelsAddress,
} from "@fluency-arcade/core/lib/apiAddresses";
import * as schema from "@fluency-arcade/server/schema";
import { eq, sql } from "drizzle-orm";

import { newPlayer, PACK_ID, type Player, wordStrike } from "./players.mts";
import { API, ask, testDb } from "./servers.mts";

const ROUNDS = 10;
const db = testDb();
let player: Player;

before(async () => {
  player = await newPlayer(API);
});

/** What the account has: its duels, its answers, and the answers its item stats count. */
async function kept() {
  const { duel, roundResult, itemStat } = schema;
  const [duels, answers, stats] = await Promise.all([
    db.$count(duel, eq(duel.userId, player.id)),
    db.$count(roundResult, eq(roundResult.userId, player.id)),
    db.select().from(itemStat).where(eq(itemStat.userId, player.id)),
  ]);
  const counted = stats.reduce(
    (sum, s) => sum + s.right + s.wrong + s.timeouts,
    0,
  );

  return { duels, answers, counted };
}

const games = (n: number) => ({
  duels: n,
  answers: n * ROUNDS,
  counted: n * ROUNDS,
});

async function send(duel: DuelRecord) {
  const request = { method: "POST", path: duelsAddress(), body: duel };

  return (await ask(API, request, player.token)).status;
}

/** Makes the item stats write, the batch's third, fail for this player while `run` runs. */
async function withItemStatsFailing(run: () => Promise<void>) {
  await db.execute(
    sql.raw(`create function refuse_item_stat() returns trigger as $$
      begin
        if new.user_id = '${player.id}' then raise exception 'refused by the API checks'; end if;
        return new;
      end $$ language plpgsql`),
  );
  await db.execute(
    sql.raw(`create trigger refuse_item_stat before insert on item_stat
      for each row execute function refuse_item_stat()`),
  );

  try {
    await run();
  } finally {
    await db.execute(sql.raw("drop function refuse_item_stat cascade"));
  }
}

// One player's games add up, so these run in order.
describe("a duel sent to the API", () => {
  const once = wordStrike({ rounds: ROUNDS });

  it("is saved whole", async () => {
    assert.equal(await send(once), 204);
    assert.deepEqual(await kept(), games(1));
  });

  it("is kept once when it is sent twice", async () => {
    assert.equal(await send(once), 204);
    assert.deepEqual(await kept(), games(1));
  });

  it("is kept once when it is sent eight times at once", async () => {
    const duel = wordStrike({ rounds: ROUNDS });
    const statuses = await Promise.all(
      Array.from({ length: 8 }, () => send(duel)),
    );

    assert.deepEqual(statuses, Array<number>(8).fill(204));
    assert.deepEqual(await kept(), games(2));
  });

  it("is not saved at all when one part fails, and is once it is sent again", async () => {
    const duel = wordStrike({ rounds: ROUNDS });

    await withItemStatsFailing(async () => {
      assert.equal(await send(duel), 500);
      assert.deepEqual(await kept(), games(2));
    });

    assert.equal(await send(duel), 204);
    assert.deepEqual(await kept(), games(3));
  });
});

describe("a save that names the account it was made as", () => {
  const best = bestAddress(PACK_ID, "word-strike");
  const { bestScore, duel } = schema;
  let ana: Player;
  let ben: Player;

  before(async () => {
    ana = await newPlayer(API);
    ben = await newPlayer(API);
  });

  /** Sends one game and its score with `session`, as `playedAs` or naming nobody. */
  async function save(session: Player, score: number, playedAs?: string) {
    const answers = [
      await ask(
        API,
        {
          method: "POST",
          path: duelsAddress(),
          body: wordStrike({ rounds: 1 }),
          playedAs,
        },
        session.token,
      ),
      await ask(
        API,
        { method: "PUT", path: best, body: { score }, playedAs },
        session.token,
      ),
    ];

    return answers.map(({ status, body }) => [status, body]);
  }

  /** How many games and which best an account has. */
  async function has({ id }: Player) {
    const [games, bests] = await Promise.all([
      db.$count(duel, eq(duel.userId, id)),
      db.select().from(bestScore).where(eq(bestScore.userId, id)),
    ]);

    return { games, best: bests.at(0)?.score ?? null };
  }

  it("is kept when that account is signed in", async () => {
    assert.deepEqual(await save(ana, 100, ana.id), [
      [204, ""],
      [204, ""],
    ]);
    assert.deepEqual(await has(ana), { games: 1, best: 100 });
  });

  it("is refused, and saved to neither, when another one is", async () => {
    const refused = [412, '{"reason":"another-account"}'];

    assert.deepEqual(await save(ben, 900, ana.id), [refused, refused]);
    assert.deepEqual(await has(ben), { games: 0, best: null });
    assert.deepEqual(await has(ana), { games: 1, best: 100 });
  });

  it("is kept for the one signed in when it names nobody, as installed apps send it", async () => {
    assert.deepEqual(await save(ben, 200), [
      [204, ""],
      [204, ""],
    ]);
    assert.deepEqual(await has(ben), { games: 1, best: 200 });
  });
});
