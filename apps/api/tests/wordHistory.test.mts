/**
 * The Wordbook, the Progress page and its breakdown against what they were
 * before their round log came packed (#1563): the same answers, byte for
 * byte, for accounts with no, little, much and odd history. Asks the server
 * code itself, on the checks' database with the clock stopped, as two
 * answers a moment apart differ.
 */
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, before, describe, it, mock } from "node:test";

import { BREAKDOWNS } from "@fluency-arcade/core/features/progress-page/breakdown";
import { WINDOWS } from "@fluency-arcade/core/features/progress-page/progressSeries";
import { RATINGS } from "@fluency-arcade/core/game/fsrs/cardOf";
import { MINIGAME_PROMPT_KINDS } from "@fluency-arcade/core/game/minigames/shared/ids";
import type { PromptKind } from "@fluency-arcade/core/game/types";
import { askableWords, loadPack } from "@fluency-arcade/core/packs/index";
import { getDb } from "@fluency-arcade/server/db";
import { readAppBreakdown } from "@fluency-arcade/server/features/progress-page/breakdownRead";
import { readAppProgress } from "@fluency-arcade/server/features/progress-page/progressRead";
import { readAppWordbook } from "@fluency-arcade/server/features/wordbook/wordbookRead";
import { addItemStats } from "@fluency-arcade/server/itemStats";
import { TEST_DATABASE_URL } from "@fluency-arcade/server/localProxy";
import { duel, roundResult, user } from "@fluency-arcade/server/schema";

import {
  breakdownBefore,
  progressBefore,
  wordbookBefore,
} from "./wordHistoryBefore.mts";

process.env.DATABASE_URL = TEST_DATABASE_URL;

const NOW = new Date("2026-12-29T09:30:15.250Z");
const DAY_MS = 86_400_000;
const PACKS = ["ko-en", "es-en"] as const;

type PackId = (typeof PACKS)[number];

/** Every game with each prompt kind it asks, flashcards too. */
const GAMES: readonly (readonly [game: string, kind: PromptKind])[] = [
  ...Object.entries(MINIGAME_PROMPT_KINDS).flatMap(([game, kinds]) =>
    kinds.map((kind) => [game, kind] as const),
  ),
  ["flashcards", "toTarget"],
  ["flashcards", "toBase"],
];

/** An account that played `games` games of 25 rounds in the pack over `days` days, some with items no pack has. */
async function played(packId: PackId, games: number, days: number) {
  const db = getDb();
  const userId = `word-history-${randomUUID()}`;
  const words = askableWords(await loadPack(packId)).slice(0, 60);

  await db.insert(user).values({
    id: userId,
    name: "Test Player",
    email: `${userId}@example.invalid`,
  });

  for (let g = 0; g < games; g += 1) {
    const [minigameId, promptKind] = GAMES[g % GAMES.length] ?? GAMES[0];
    const startedAt = new Date(
      NOW.getTime() - (days * DAY_MS * (games - g)) / games - 200_000,
    );
    const id = randomUUID();
    const rounds = Array.from({ length: 25 }, (_, i) => {
      const n = g * 7 + i * i;
      const word = words[n % words.length];
      const outcome =
        n % 5 === 3 ? "wrong" : n % 17 === 4 ? "timeout" : "correct";

      return {
        itemId: n % 23 === 0 ? "gone.item" : word.id,
        promptKind,
        outcome,
        given:
          outcome === "wrong"
            ? (words[(n + 1) % 4]?.target ?? null)
            : outcome === "correct"
              ? word.target
              : null,
        answerMs: outcome === "timeout" ? null : (n * 379) % 9_000,
        rating:
          minigameId === "flashcards"
            ? outcome === "correct"
              ? RATINGS[1 + (n % 3)]
              : ("again" as const)
            : null,
        at: new Date(startedAt.getTime() + i * 6_003),
      } as const;
    });

    await db.insert(duel).values({
      id,
      userId,
      packId,
      minigameId,
      score: 0,
      stageReached: 1,
      rounds: rounds.length,
      startedAt,
      endedAt: startedAt,
      answerBy: ([null, "type", "pick", "build"] as const)[g % 4],
    });
    await db.insert(roundResult).values(
      rounds.map((r) => ({
        ...r,
        duelId: id,
        userId,
        packId,
        promptId: r.itemId,
        stage: 1,
      })),
    );
    await addItemStats(
      userId,
      packId,
      rounds.map((r) => ({ r, at: r.at })),
    );
  }

  return userId;
}

/** The same JSON, letter for letter: what an app is sent. */
const same = (now: unknown, was: unknown) => {
  assert.equal(JSON.stringify(now), JSON.stringify(was));
};

describe("word history as it was before the packed round log", () => {
  before(() => {
    mock.timers.enable({ apis: ["Date"], now: NOW });
  });
  after(() => {
    mock.timers.reset();
  });

  for (const [name, games, days] of [
    ["no answers", 0, 0],
    ["one game, today", 1, 0],
    ["every game once, in a week and a half", GAMES.length, 11],
    ["much history, over seven months", 120, 210],
  ] as const) {
    it(name, async () => {
      const userId = await played("ko-en", games, days);

      // The second pack has nothing: the account plays one language.
      for (const packId of PACKS) {
        same(
          await readAppWordbook(userId, packId),
          await wordbookBefore(userId, packId),
        );

        for (const window of WINDOWS) {
          same(
            await readAppProgress(userId, packId, window),
            await progressBefore(userId, packId, window),
          );

          for (const by of BREAKDOWNS) {
            same(
              await readAppBreakdown(userId, packId, window, by),
              await breakdownBefore(userId, packId, window, by),
            );
          }
        }
      }
    });
  }

  it("has something to compare: several labels, words in trouble and every week", async () => {
    const read = await readAppWordbook(
      await played("ko-en", 120, 210),
      "ko-en",
    );

    assert.ok(read?.boards.today);
    assert.ok(Object.values(read.book.counts).filter((n) => n > 0).length >= 2);
    assert.ok(read.boards.today.trouble.length > 0);
    assert.equal(read.boards.weeks.length, 6);
  });
});
