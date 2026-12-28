import { randomUUID } from "node:crypto";

import { dayBefore, utcDay } from "@fluency-arcade/core/features/daily/daily";
import { dailyItems } from "@fluency-arcade/core/features/daily/dailySet";
import { STREAK_CASES } from "@fluency-arcade/core/features/daily/streakCases";
import { loadPack } from "@fluency-arcade/core/packs/index";
import * as schema from "@fluency-arcade/server/schema";
import { expect, type Page } from "@playwright/test";
import { eq } from "drizzle-orm";

import { PACK } from "./fixtures/guest";
import { right, WORDS, wrong } from "./fixtures/history";
import { test, testDb } from "./fixtures/signedIn";

/**
 * Games sent late (#1476), as the phone app sends them after offline play:
 * each counts for the time it was played, in whatever order they arrive.
 * Nothing shows, so these send games to the app's route and read what is kept.
 */

const MINUTE_MS = 60_000;
const DAY_MS = 24 * 60 * MINUTE_MS;
const WORD = WORDS[0];
/** WORD run out of time on. */
const TIMEOUT = {
  ...wrong(WORD),
  outcome: "timeout" as const,
  given: null,
  answerMs: null,
};

/** The UTC day `n` days ago. */
const daysAgo = (n: number) => utcDay(new Date(Date.now() - n * DAY_MS));

/** How long ago `time` ("23:50") on a UTC day was. */
const since = (day: string, time: string) =>
  Date.now() - Date.parse(`${day}T${time}:00Z`);

/** A one-minute Word Strike game with an answer every second, from its first second. */
const game = (rounds: ReturnType<typeof right>[], agoMs?: number) => ({
  id: randomUUID(),
  packId: PACK,
  minigameId: "word-strike",
  direction: "toTarget",
  mode: "solo",
  score: 10,
  stageReached: 1,
  durationMs: MINUTE_MS,
  rounds: rounds.map((r, i) => ({ ...r, stage: 1, atMs: (i + 1) * 1000 })),
  ...(agoMs !== undefined && { agoMs }),
});

const setOf = async (day: string) => dailyItems(await loadPack(PACK), day);

/** A daily challenge of `day`, every item right: its set's, or the `items` given. */
async function daily(
  day: string,
  agoMs?: number,
  items?: { id: string; target: string }[],
) {
  return {
    ...game(
      (items ?? (await setOf(day))).map((item) => ({
        ...right(item),
        promptKind: "toBase" as const,
      })),
      agoMs,
    ),
    minigameId: "multiple-choice",
    direction: null,
    daily: { day },
  };
}

/** Sends a game as the phone app does; answers when it was sent, before and after. */
async function send(page: Page, data: object) {
  const before = Date.now();
  const response = await page.request.post("/api/duels", { data });

  expect(response.status()).toBe(204);

  return { before, after: Date.now() };
}

const duels = (userId: string) =>
  testDb.select().from(schema.duel).where(eq(schema.duel.userId, userId));

const roundTimes = async (userId: string) =>
  (
    await testDb
      .select({ at: schema.roundResult.at })
      .from(schema.roundResult)
      .where(eq(schema.roundResult.userId, userId))
      .orderBy(schema.roundResult.id)
  ).map(({ at }) => at.getTime());

/** WORD's item stats, the only word the Word Strike games here ask. */
async function stats(userId: string) {
  const [row] = await testDb
    .select()
    .from(schema.itemStat)
    .where(eq(schema.itemStat.userId, userId));

  return row;
}

const streak = async (userId: string) =>
  (
    await testDb
      .select({
        lastDay: schema.dailyStreak.lastDay,
        current: schema.dailyStreak.current,
        best: schema.dailyStreak.best,
      })
      .from(schema.dailyStreak)
      .where(eq(schema.dailyStreak.userId, userId))
  ).at(0);

for (const { name, agoMs } of [
  {
    name: "a game sent a day late is kept for when it was played",
    agoMs: DAY_MS,
  },
  { name: "a game that doesn't say when it ended has just ended" },
]) {
  test(name, async ({ page, signedIn }) => {
    const { before, after } = await send(
      page,
      game([right(WORD), wrong(WORD)], agoMs),
    );
    const [kept] = await duels(signedIn.id);
    const ended = kept.endedAt.getTime();
    const started = ended - MINUTE_MS;

    expect(ended).toBeGreaterThanOrEqual(before - (agoMs ?? 0));
    expect(ended).toBeLessThanOrEqual(after - (agoMs ?? 0));
    expect(kept.startedAt.getTime()).toBe(started);
    expect(await roundTimes(signedIn.id)).toEqual([
      started + 1000,
      started + 2000,
    ]);
    expect(await stats(signedIn.id)).toMatchObject({
      right: 1,
      wrong: 1,
      streak: 0,
      lastOutcome: "wrong",
      firstSeenAt: new Date(started + 1000),
      lastSeenAt: new Date(started + 2000),
      lastMissedAt: new Date(started + 2000),
    });
  });
}

test("games played in order add to a word's stats as they arrive", async ({
  page,
  signedIn,
}) => {
  await send(page, game([wrong(WORD), right(WORD)], 2 * DAY_MS));
  const first = await stats(signedIn.id);

  await send(page, game([right(WORD), right(WORD)], DAY_MS));
  const second = await stats(signedIn.id);

  expect(second).toMatchObject({
    right: 3,
    wrong: 1,
    streak: 3,
    lastOutcome: "correct",
    firstSeenAt: first.firstSeenAt,
    lastMissedAt: first.lastMissedAt,
  });
  expect(second.lastSeenAt.getTime()).toBeGreaterThan(
    first.lastSeenAt.getTime(),
  );

  // Its right answer came before its miss, so the run starts again at none.
  await send(page, game([right(WORD), wrong(WORD)]));
  expect(await stats(signedIn.id)).toMatchObject({
    right: 4,
    wrong: 2,
    streak: 0,
    lastOutcome: "wrong",
  });
});

test("a game older than a word's last answer adds its counts and leaves the latest", async ({
  page,
  signedIn,
}) => {
  await send(page, game([right(WORD), right(WORD)]));
  const newest = await stats(signedIn.id);

  // Never missed so far: the older game's miss is the last one, and its first answer the first seen.
  await send(page, game([wrong(WORD), TIMEOUT], 2 * DAY_MS));
  const older = await stats(signedIn.id);
  const start = (await duels(signedIn.id))
    .map((d) => d.startedAt.getTime())
    .sort((a, b) => a - b)[0];

  expect(older).toEqual({
    ...newest,
    wrong: 1,
    timeouts: 1,
    firstSeenAt: new Date(start + 1000),
    lastMissedAt: new Date(start + 2000),
  });

  // Between the two: neither the first seen nor the last answer, and no miss.
  await send(page, game([right(WORD)], DAY_MS));
  expect(await stats(signedIn.id)).toEqual({ ...older, right: 3 });

  // Older than all of them: its miss isn't the last one.
  await send(page, game([wrong(WORD)], 3 * DAY_MS));
  const oldest = await stats(signedIn.id);

  expect(oldest).toEqual({
    ...older,
    right: 3,
    wrong: 2,
    firstSeenAt: oldest.firstSeenAt,
  });
  expect(oldest.firstSeenAt.getTime()).toBeLessThan(
    older.firstSeenAt.getTime(),
  );
});

test("a right answer sent late doesn't undo a later miss", async ({
  page,
  signedIn,
}) => {
  await send(page, game([wrong(WORD)]));
  const missed = await stats(signedIn.id);

  await send(page, game([right(WORD)], DAY_MS));
  const after = await stats(signedIn.id);

  expect(after).toEqual({
    ...missed,
    right: 1,
    firstSeenAt: after.firstSeenAt,
  });
});

for (const { name, kept, day, after } of STREAK_CASES) {
  test(`the streak: ${name}`, async ({ page, signedIn }) => {
    // The cases' day 0 is two days ago, so every daily here is sent late.
    const on = (n: number) => daysAgo(2 - n);

    if (kept) {
      await testDb.insert(schema.dailyStreak).values({
        userId: signedIn.id,
        packId: PACK,
        lastDay: on(kept.lastDay),
        current: kept.current,
        best: kept.current,
      });
    }

    await send(page, await daily(on(day), since(on(day), "12:00")));
    expect(await streak(signedIn.id)).toEqual({
      lastDay: on(after.lastDay),
      current: after.current,
      best: Math.max(kept?.current ?? 0, after.current),
    });
  });
}

test("a daily sent the next day counts if it was finished before midnight UTC", async ({
  page,
  signedIn,
}) => {
  const today = daysAgo(0);
  const day = dayBefore(dayBefore(today));

  // Finished ten minutes into the next day: kept, but the day isn't done.
  await send(page, await daily(day, since(dayBefore(today), "00:10")));
  expect(await duels(signedIn.id)).toHaveLength(1);
  expect(await streak(signedIn.id)).toBeUndefined();

  await send(page, await daily(day, since(day, "23:50")));
  expect(await duels(signedIn.id)).toHaveLength(2);
  expect(await streak(signedIn.id)).toEqual({
    lastDay: day,
    current: 1,
    best: 1,
  });
});

test("a late daily counts though the pack has gained words since", async ({
  page,
  signedIn,
}) => {
  const played = daysAgo(1);
  const today = daysAgo(0);
  const noon = since(played, "12:00");
  /** `day`'s set with its first item swapped, as another version of the pack would deal it. */
  const older = async (day: string) => {
    const set = await setOf(day);
    const other = WORDS.filter((w) => !set.some((i) => i.id === w.id))[0];

    return [other, ...set.slice(1)];
  };
  const items = await older(played);

  // Not late: only the set dealt today will do.
  await send(page, await daily(today, undefined, await older(today)));
  // Late, but no daily: an item twice, a sixth round, another minigame.
  await send(page, await daily(played, noon, [...items.slice(1), items[1]]));
  await send(
    page,
    await daily(played, noon, [...items, (await setOf(played))[0]]),
  );
  await send(page, {
    ...(await daily(played, noon, items)),
    minigameId: "word-strike",
    direction: "toBase",
  });
  expect(await duels(signedIn.id)).toHaveLength(0);

  await send(page, await daily(played, noon, items));
  expect(await duels(signedIn.id)).toHaveLength(1);
  expect(await roundTimes(signedIn.id)).toHaveLength(items.length);
  expect(await streak(signedIn.id)).toEqual({
    lastDay: played,
    current: 1,
    best: 1,
  });
});

/** What the account's kept story games say of their scene. */
const storyGames = async (userId: string) =>
  (await duels(userId)).map(({ mode, sceneId, stageReached, rounds }) => ({
    mode,
    sceneId,
    stageReached,
    rounds,
  }));

for (const { name, sceneId, lines } of [
  // No scene has a line 101, so this one can't be the scene as it is now.
  { name: "has changed", sceneId: "cafe", lines: [2, 101] },
  { name: "is gone", sceneId: "no-such-scene", lines: [2, 4] },
]) {
  test(`a late story game is kept though its scene ${name} since`, async ({
    page,
    signedIn,
  }) => {
    /** A Hard game right on every line, each using one word. */
    const story = (agoMs?: number, words = WORDS) => {
      const base = game(
        lines.map((_, i) => right(words[i])),
        agoMs,
      );

      return {
        ...base,
        minigameId: "story-hard",
        direction: null,
        mode: "story",
        sceneId,
        stageReached: lines.length,
        rounds: base.rounds.map((r, i) => ({
          ...r,
          promptId: `${sceneId}.${lines[i]}`,
          stage: i + 1,
        })),
      };
    };

    // Not late: only the scene as it is now will do.
    await send(page, story());
    // Late, but with an item the pack never had.
    await send(
      page,
      story(DAY_MS, [{ ...WORDS[0], id: "no-such-item" }, ...WORDS.slice(1)]),
    );
    expect(await duels(signedIn.id)).toHaveLength(0);

    await send(page, story(DAY_MS));
    expect(await storyGames(signedIn.id)).toEqual([
      { mode: "story", sceneId, stageReached: 2, rounds: 2 },
    ]);
    expect(await roundTimes(signedIn.id)).toHaveLength(2);
  });
}

test("a late game sent twice is kept once", async ({ page, signedIn }) => {
  const late = game([right(WORD)], DAY_MS);

  await send(page, late);
  const once = await stats(signedIn.id);

  // Sent again later, it says it ended longer ago.
  await send(page, { ...late, agoMs: DAY_MS + MINUTE_MS });
  expect(await duels(signedIn.id)).toHaveLength(1);
  expect(await stats(signedIn.id)).toEqual(once);
});
