import { randomUUID } from "node:crypto";

import type { MinigameId } from "@fluency-arcade/core/game/minigames/shared/ids";
import {
  type AnswerBy,
  mainMeaning,
  type PromptKind,
  type Reason,
} from "@fluency-arcade/core/game/types";
import gaps from "@fluency-arcade/core/packs/es-en/gaps.json";
import grammar from "@fluency-arcade/core/packs/es-en/grammar.json";
import phrases from "@fluency-arcade/core/packs/es-en/phrases.json";
import words from "@fluency-arcade/core/packs/es-en/words.json";
import { askableWords } from "@fluency-arcade/core/packs/index";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { totalsByItem } from "@fluency-arcade/server/features/wordbook/itemTotals";
import * as schema from "@fluency-arcade/server/schema";
import { sql } from "drizzle-orm";

import { PACK } from "./guest";
import { testDb } from "./signedIn";

/**
 * Word history seeded straight into the test database, as recording each
 * duel in turn would store it (ADR 0008), for tests that need more of it than
 * a game could play. The words and gap sentences are PACK's.
 */

const DAY_MS = 24 * 60 * 60 * 1000;

/** PACK's words still asked, in pack order. */
export const WORDS = words.filter((w) => !("retired" in w && w.retired));

/** PACK's phrases still asked, in pack order. */
export const PHRASES = phrases.filter((p) => !("retired" in p && p.retired));

/** PACK's first gap sentence still asked. */
export const GAP = gaps.find((g) => !("retired" in g && g.retired)) ?? gaps[0];

type Round = {
  itemId: string;
  promptId: string;
  promptKind: PromptKind;
  outcome: Reason;
  given: string | null;
  answerMs: number | null;
};

/** Word Strike, the meaning shown: a right answer in the target language (a word's or a phrase's). */
export const right = (word: { id: string; target: string }): Round => ({
  itemId: word.id,
  promptId: word.id,
  promptKind: "toTarget",
  outcome: "correct",
  given: word.target,
  answerMs: 2000,
});

/** Word Strike, the meaning shown: `given` typed instead of the word. */
export const wrong = (
  word: { id: string; target: string },
  given = "zzzz",
): Round => ({
  ...right(word),
  outcome: "wrong",
  given,
  answerMs: 3000,
});

/** Gap Guard: the gap sentence's wrong option picked. */
export const wrongGap = (): Round => ({
  itemId: GAP.tests,
  promptId: GAP.id,
  promptKind: "gap",
  outcome: "wrong",
  given: GAP.options.find((o) => o !== GAP.answer) ?? null,
  answerMs: 2500,
});

/** Gap Guard: a right answer to a gap sentence testing `itemId` (a grammar item or a word). */
export const rightGap = (itemId: string): Round => {
  const gap =
    gaps.find((g) => g.tests === itemId && !("retired" in g && g.retired)) ??
    GAP;

  return {
    itemId: gap.tests,
    promptId: gap.id,
    promptKind: "gap",
    outcome: "correct",
    given: gap.answer,
    answerMs: 2000,
  };
};

/** PACK's item with the longest target of all its words, phrases and grammar. */
export const LONGEST = [...words, ...phrases, ...grammar]
  .filter((item) => !("retired" in item && item.retired))
  .map(({ id, kind, target }) => ({ id, kind, target }))
  .sort((a, b) => b.target.length - a.target.length)[0];

/**
 * LONGEST answered in two games, right each time: Gap Guard and Sentence
 * building for a grammar item (asked through its gap sentences), Word
 * Strike both ways for a word or phrase.
 */
export function longestTwoGames(daysAgo = 1): SeedDuel[] {
  if (LONGEST.kind === "grammar") {
    return [
      { daysAgo, minigameId: "gap-guard", rounds: [rightGap(LONGEST.id)] },
      {
        daysAgo,
        minigameId: "sentence-building",
        rounds: [rightGap(LONGEST.id)],
      },
    ];
  }

  const round = (promptKind: "toTarget" | "toBase"): Round => ({
    itemId: LONGEST.id,
    promptId: LONGEST.id,
    promptKind,
    outcome: "correct",
    given: null,
    answerMs: 2000,
  });

  return [
    { daysAgo, rounds: [round("toTarget")] },
    { daysAgo, direction: "toBase", rounds: [round("toBase")] },
  ];
}

export type SeedDuel = {
  daysAgo: number;
  rounds: Round[];
  minigameId?: MinigameId;
  /** Word Strike's direction (toTarget when left out); other minigames keep none. */
  direction?: "toTarget" | "toBase";
  /** How its answers were given (#1210); none when left out, as for a duel from before. */
  answerBy?: AnswerBy;
};

/**
 * A word's duels in all six games and directions a word can be answered in,
 * a right answer in each, from `daysAgo` days back: the most a word stats
 * page shows.
 */
export const sixWays = (
  word: (typeof WORDS)[number],
  daysAgo = 1,
): SeedDuel[] => [
  { daysAgo, rounds: [right(word)] },
  {
    daysAgo,
    direction: "toBase",
    rounds: [
      { ...right(word), promptKind: "toBase", given: word.base[0] ?? null },
    ],
  },
  { daysAgo, minigameId: "multiple-choice", rounds: [right(word)] },
  {
    daysAgo,
    minigameId: "matching-pairs",
    rounds: [{ ...right(word), promptKind: "matchToTarget" }],
  },
  {
    daysAgo,
    minigameId: "typing-race",
    rounds: [{ ...right(word), promptKind: "typing" }],
  },
  { daysAgo, minigameId: "listening", rounds: [right(word)] },
];

/**
 * Duels in `pack` that find something for every part of TROUBLE WORDS and
 * WEAK SPOTS: five words missed four days running into the target language,
 * two of them given for each other, beside twenty known but slow the other
 * way. The pack's shortest words, so each fits on one line.
 */
export function everyFinding(pack: LanguagePack): SeedDuel[] {
  const words = askableWords(pack).sort(
    (a, b) =>
      a.target.length +
      mainMeaning(a).length -
      (b.target.length + mainMeaning(b).length),
  );
  const missed = words.slice(0, 5);
  const [a, b, ...others] = missed;
  const known = words.slice(5, 25);

  return [4, 3, 2, 1].flatMap((daysAgo): SeedDuel[] => [
    {
      daysAgo,
      answerBy: "type",
      rounds: [
        wrong(a, b.target),
        wrong(b, a.target),
        ...others.map((w) => wrong(w)),
      ],
    },
    {
      daysAgo,
      direction: "toBase",
      answerBy: "type",
      rounds: known.map((w) => ({
        ...right(w),
        promptKind: "toBase",
        given: mainMeaning(w),
        answerMs: 3500,
      })),
    },
  ]);
}

/** Stores the duels, oldest first, with their rounds and the item stats they add up to, in PACK unless another pack is given. A second call adds to the first: its duels are the later ones. */
export async function seedHistory(
  userId: string,
  duels: SeedDuel[],
  packId: string = PACK,
) {
  const now = Date.now();
  const played: { duelId: string; r: Round; at: Date }[] = [];
  const duelRows = [...duels]
    .sort((a, b) => b.daysAgo - a.daysAgo)
    .map((d, n): typeof schema.duel.$inferInsert => {
      const id = randomUUID();
      // A minute apart within a day, so the order is the order given.
      const startedAt = new Date(
        now - d.daysAgo * DAY_MS - 60 * 60_000 + n * 60_000,
      );
      const minigameId = d.minigameId ?? "word-strike";

      d.rounds.forEach((r, i) =>
        played.push({
          duelId: id,
          r,
          at: new Date(startedAt.getTime() + (i + 1) * 1000),
        }),
      );

      return {
        id,
        userId,
        packId,
        minigameId,
        direction:
          minigameId === "word-strike" ? (d.direction ?? "toTarget") : null,
        answerBy: d.answerBy,
        score: 0,
        stageReached: 1,
        rounds: d.rounds.length,
        startedAt,
        endedAt: new Date(startedAt.getTime() + (d.rounds.length + 1) * 1000),
      };
    });

  await testDb.batch([
    testDb.insert(schema.duel).values(duelRows),
    testDb.insert(schema.roundResult).values(
      played.map(({ duelId, r, at }) => ({
        duelId,
        userId,
        packId,
        ...r,
        stage: 1,
        at,
      })),
    ),
    testDb
      .insert(schema.itemStat)
      .values(totalsByItem(played).map((t) => ({ userId, packId, ...t })))
      .onConflictDoUpdate({
        target: [
          schema.itemStat.userId,
          schema.itemStat.packId,
          schema.itemStat.itemId,
          schema.itemStat.promptKind,
        ],
        // As the app adds a duel's totals (`addItemStats`, which is server-only).
        set: {
          right: sql`${schema.itemStat.right} + excluded.right`,
          wrong: sql`${schema.itemStat.wrong} + excluded.wrong`,
          timeouts: sql`${schema.itemStat.timeouts} + excluded.timeouts`,
          streak: sql`case when excluded.last_missed_at is null then ${schema.itemStat.streak} + excluded.streak else excluded.streak end`,
          lastOutcome: sql`excluded.last_outcome`,
          lastSeenAt: sql`excluded.last_seen_at`,
          lastMissedAt: sql`coalesce(excluded.last_missed_at, ${schema.itemStat.lastMissedAt})`,
        },
      }),
  ]);
}
