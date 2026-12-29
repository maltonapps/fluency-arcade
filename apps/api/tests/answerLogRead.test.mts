/**
 * The packed round log against the plain one (#1563): the database packs the
 * answers and the server unpacks them, so both together must give what is
 * stored. On the checks' own database.
 */
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { before, describe, it } from "node:test";

import { ANSWER_BY } from "@fluency-arcade/core/config/game";
import { RATINGS } from "@fluency-arcade/core/game/fsrs/cardOf";
import { PROMPT_KINDS } from "@fluency-arcade/core/game/minigames/shared/ids";
import { OUTCOMES } from "@fluency-arcade/core/game/types";
import { getDb } from "@fluency-arcade/server/db";
import { readAnswerRows } from "@fluency-arcade/server/features/study/data/due";
import {
  answerLog,
  gameAnswers,
} from "@fluency-arcade/server/features/wordbook/answerLog";
import {
  readAnswerLog,
  readGameLog,
} from "@fluency-arcade/server/features/wordbook/data/answerLogRead";
import { TEST_DATABASE_URL } from "@fluency-arcade/server/localProxy";
import { duel, roundResult, user } from "@fluency-arcade/server/schema";

process.env.DATABASE_URL = TEST_DATABASE_URL;

const PACK_ID = "ko-en";
const START = new Date("2026-12-29T09:30:15.123Z").getTime();
const ITEMS = ["a", "b", "c"];
const GAMES = ["word-strike", "flashcards"];
const userId = `answer-log-${randomUUID()}`;

/** Every prompt kind, outcome, rating and way of answering together, in two games, each with its duel's. */
const played = GAMES.flatMap((game) =>
  [null, ...ANSWER_BY].map((answerBy) => ({
    id: randomUUID(),
    game,
    answerBy,
    answers: PROMPT_KINDS.flatMap((promptKind) =>
      OUTCOMES.flatMap((outcome) =>
        [null, ...RATINGS].map((rating, i) => ({
          itemId: ITEMS[i % ITEMS.length] ?? "a",
          promptKind,
          outcome,
          rating,
          answerMs: outcome === "timeout" ? null : i * 700,
          // Several at the same moment, which must keep their order.
          at: new Date(START + (i % 2) * 86_400_001),
        })),
      ),
    ),
  })),
);

/** What is stored outside Typing race, in the order it was saved. */
const stored = played.flatMap(({ answerBy, answers }) =>
  answers
    .filter((a) => a.promptKind !== "typing")
    .map((a) => ({ ...a, answerBy })),
);

/** The same with each answer's game. */
const storedGames = played.flatMap(({ game, answerBy, answers }) =>
  answers
    .filter((a) => a.promptKind !== "typing")
    .map((a) => ({ ...a, answerBy, game })),
);

const byItem = <R extends { itemId: string }>(rows: Iterable<R>) =>
  [...rows].sort((a, b) => a.itemId.localeCompare(b.itemId));

describe("the packed round log", () => {
  before(async () => {
    const db = getDb();

    await db.insert(user).values({
      id: userId,
      name: "Test Player",
      email: `${userId}@example.invalid`,
    });

    for (const { id, game, answerBy, answers } of played) {
      await db.insert(duel).values({
        id,
        userId,
        packId: PACK_ID,
        minigameId: game,
        answerBy,
        score: 0,
        stageReached: 1,
        rounds: answers.length,
        startedAt: new Date(START),
        endedAt: new Date(START),
      });
      await db.insert(roundResult).values(
        answers.map((a) => ({
          ...a,
          duelId: id,
          userId,
          packId: PACK_ID,
          promptId: a.itemId,
          stage: 1,
        })),
      );
    }
  });

  it("unpacks to the plain one, each item's answers in the order saved", async () => {
    const { rows } = answerLog(
      await readAnswerLog(userId, PACK_ID),
      new Set(ITEMS),
    );
    const unpacked = byItem(rows);

    assert.deepEqual(unpacked, byItem(stored));

    const sorted = (all: readonly object[]) =>
      all.map((r) => JSON.stringify(Object.entries(r).sort())).sort();

    assert.deepEqual(
      sorted(unpacked),
      sorted(await readAnswerRows(userId, PACK_ID)),
    );
  });

  it("unpacks to the plain one with each answer's game", async () => {
    const byGame = <R extends { itemId: string; game: string }>(rows: R[]) =>
      byItem(rows).sort((a, b) => a.game.localeCompare(b.game));

    assert.deepEqual(
      byGame(gameAnswers(await readGameLog(userId, PACK_ID))),
      byGame(storedGames),
    );
  });

  it("has nothing for an account that never played the pack", async () => {
    assert.deepEqual(await readAnswerLog(userId, "es-en"), []);
    assert.deepEqual(await readGameLog(userId, "es-en"), []);
  });
});
