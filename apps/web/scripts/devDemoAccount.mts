/**
 * Makes a fake account on the `dev` branch of the Neon database, for demos that need one: Demo
 * Player (demo@example.invalid), with word history in the default language pack so the Wordbook
 * has several pages of missed and best items and the practice chooser opens. Then prints a session cookie to set
 * in the demo browser, so nobody signs in or types a password. Refuses to run on any database but
 * the dev branch. Running it again replaces the account and its history.
 *
 *   pnpm db:demo-account
 *
 * With `--runs`, the history is instead a few items on runs (misses in a row) for the Wordbook's
 * RUN filter: 5 words missed 3 times in a row, 5 twice and 5 once, each typed in the base
 * language, and one gap sentence's item missed 3 times in a row in Gap Guard.
 *
 * The account has premium for a year; with `--no-premium` it has none.
 */
import { randomBytes, randomUUID } from "node:crypto";

import { DEFAULT_PACK_ID } from "@fluency-arcade/core/config/game";
import { missRun } from "@fluency-arcade/core/features/wordbook/wordbookRun";
import type { MinigameId } from "@fluency-arcade/core/game/minigames/shared/ids";
import type {
  Direction,
  PromptKind,
  Reason,
} from "@fluency-arcade/core/game/types";
import { isAcceptedAnswer } from "@fluency-arcade/core/lib/matching";
import {
  askableGaps,
  askableWords,
  loadPack,
} from "@fluency-arcade/core/packs/index";
import { neon } from "@neondatabase/serverless";
import nextEnv from "@next/env";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/neon-http";

import { totalsByItem } from "../src/features/wordbook/itemTotals.ts";
import {
  duel,
  itemStat,
  premium,
  roundResult,
  session,
  user,
} from "../src/server/schema.ts";
import { hostOf } from "./migrate.mts";

/** The dev branch's Neon endpoint (README: Accounts); every other host is refused. */
const DEV_ENDPOINT = "ep-solitary-river-bjkvvvl2";
const EMAIL = "demo@example.invalid";
const NAME = "Demo Player";
/** Better Auth's session cookie on plain http (no __Secure- prefix). */
const COOKIE = "better-auth.session_token";
const SESSION_DAYS = 7;
const PREMIUM_DAYS = 365;
const DAY_MS = 24 * 60 * 60 * 1000;

const fail = (message: string): never => {
  console.error(`✗ ${message}`);
  process.exit(1);
};

// Development mode reads the same env files as `pnpm dev`, and never .env.production*.
nextEnv.loadEnvConfig(process.cwd(), true);
const url = process.env.DATABASE_URL ?? "";
const secret = process.env.BETTER_AUTH_SECRET ?? "";
const host = hostOf(url);

if (!host) {
  fail("DATABASE_URL isn't set to a postgresql:// URL (README: Accounts).");
}

if (
  !host?.startsWith(`${DEV_ENDPOINT}.`) &&
  !host?.startsWith(`${DEV_ENDPOINT}-pooler.`)
) {
  fail(`${host} isn't the dev branch (${DEV_ENDPOINT}); nothing was written.`);
}

if (!secret) {
  fail("BETTER_AUTH_SECRET isn't set, so no session cookie can be signed.");
}

console.log(`Writing the demo account to the dev database at ${host}`);

// Words 16 on: 70 more missed items (the first 40 answered often enough for BEST), then 10
// always right, so with the first 16 words MISSED and BEST each have 4 pages at 20 items a page;
// then 3 answered right twice on the last day, which stay NEW.
const BULK_START = 16;
const BEST_MISSED_END = 56;
const MISSED_END = 86;
const BULK_END = 96;
const NEW_END = 99;
// Words NEW_END on: a Word Strike duel each week for the five weeks before the
// four days, right more often each week, so PROGRESS draws six weeks (#599).
const WEEKS_END = NEW_END + 40;
const WEEKS_BEFORE = 5;

type Round = {
  itemId: string;
  promptId: string;
  promptKind: PromptKind;
  outcome: Reason;
  given: string | null;
  answerMs: number | null;
};

const pack = await loadPack(DEFAULT_PACK_ID);
const { meta, matching } = pack;
const words = askableWords(pack);
const gaps = askableGaps(pack);

if (words.length < WEEKS_END) {
  fail(`${DEFAULT_PACK_ID} has too few words for the demo history.`);
}

/** Word i's accepted answers, and the language they're in, for a Word Strike round. */
const accepted = (i: number, kind: Direction) =>
  kind === "toTarget"
    ? { forms: [words[i].target], lang: meta.target.code }
    : { forms: words[i].base, lang: meta.base.code };
const right = (i: number, kind: Direction, ms: number): Round => ({
  itemId: words[i].id,
  promptId: words[i].id,
  promptKind: kind,
  outcome: "correct",
  given: accepted(i, kind).forms[0],
  answerMs: ms,
});

/** A wrong answer a player might give: the answer of a later word that doesn't count for word i. */
function wrong(i: number, kind: Direction, skip: number): Round {
  const { forms, lang } = accepted(i, kind);
  const others = words.map(
    (_, j) => accepted((i + 1 + skip + j) % words.length, kind).forms[0],
  );
  const given =
    others.find((o) => !isAcceptedAnswer(o, forms, matching, lang)) ??
    fail(`no wrong answer for ${words[i].id}`);

  return {
    itemId: words[i].id,
    promptId: words[i].id,
    promptKind: kind,
    outcome: "wrong",
    given,
    answerMs: 3100,
  };
}

const slow = (i: number, kind: Direction): Round => ({
  itemId: words[i].id,
  promptId: words[i].id,
  promptKind: kind,
  outcome: "timeout",
  given: null,
  answerMs: null,
});

/** Duels a day apart, oldest first, so missed items have different "last missed" days. */
const DAYS = 4;
const duels: {
  day: number;
  minigameId: MinigameId;
  direction: Direction | null;
  rounds: Round[];
}[] = [];
const RUNS_ONLY = process.argv.includes("--runs");
const PREMIUM = !process.argv.includes("--no-premium");

if (RUNS_ONLY) {
  // Each day's outcome per run length; a right answer ends the misses before it.
  const PLAN = { 3: "RMMM", 2: "MRMM", 1: "MMRM" } as const;
  const gap = gaps.find(
    (g) => !words.slice(0, 15).some((w) => w.id === g.tests),
  );

  for (let d = 0; d < DAYS; d++) {
    const rounds = ([3, 2, 1] as const).flatMap((run, n) =>
      Array.from({ length: 5 }, (_, k): Round => {
        const i = 5 * n + k;

        if (PLAN[run][d] === "R") {
          return right(i, "toBase", 2000 + 100 * k);
        }

        return k === 0 && d === 2
          ? slow(i, "toBase")
          : wrong(i, "toBase", 10 + d);
      }),
    );

    duels.push({
      day: d,
      minigameId: "word-strike",
      direction: "toBase",
      rounds,
    });

    if (gap && d > 0) {
      const given = gap.options.find((o) => o !== gap.answer) ?? gap.answer;

      duels.push({
        day: d,
        minigameId: "gap-guard",
        direction: null,
        rounds: [
          {
            itemId: gap.tests,
            promptId: gap.id,
            promptKind: "gap",
            outcome: "wrong",
            given,
            answerMs: 2600,
          },
        ],
      });
    }
  }
} else {
  for (let d = 0; d < DAYS; d++) {
    const toTarget: Round[] = [];
    const toBase: Round[] = [];

    // Words 0–7: right until their last missed day (one of the four), missed then, not asked after;
    // words 0 and 1 are missed once more on the last day.
    for (let i = 0; i < 8; i++) {
      if (d < i % DAYS) {
        toTarget.push(right(i, "toTarget", 2400 + 150 * i));
      } else if (d === i % DAYS || i < 2) {
        toTarget.push(
          i % 3 === 0 ? slow(i, "toTarget") : wrong(i, "toTarget", 10 + d),
        );
      }
    }

    // Words 8–15: right every time, both ways, so they make BEST.
    for (let i = 8; i < 16; i++) {
      toTarget.push(right(i, "toTarget", 1800 + 90 * i));

      if (i % 2 === 0 || d % 2 === 0) {
        toBase.push(right(i, "toBase", 1500 + 70 * i));
      }
    }

    // Words 0–3 toBase: a miss among right answers.
    for (let i = 0; i < 4; i++) {
      toBase.push(d === i ? wrong(i, "toBase", 10) : right(i, "toBase", 2000));
    }

    duels.push({
      day: d,
      minigameId: "word-strike",
      direction: "toTarget",
      rounds: toTarget,
    });
    duels.push({
      day: d,
      minigameId: "word-strike",
      direction: "toBase",
      rounds: toBase,
    });
    // Gap Guard: a few gap sentences, the first two missed last.
    const gapRounds = gaps.slice(0, 4).map((g, i): Round => {
      const missed = i < 2 && d === DAYS - 1;
      const given = g.options.find((o) => o !== g.answer) ?? g.answer;

      return {
        itemId: g.tests,
        promptId: g.id,
        promptKind: "gap",
        outcome: missed ? "wrong" : "correct",
        given: missed ? given : g.answer,
        answerMs: 2600,
      };
    });

    if (gapRounds.length) {
      duels.push({
        day: d,
        minigameId: "gap-guard",
        direction: null,
        rounds: gapRounds,
      });
    }

    // Matching pairs: words 0–3 paired right, quicker each day, so an opened
    // row's HISTORY has a speed line and WHERE more than one game.
    duels.push({
      day: d,
      minigameId: "matching-pairs",
      direction: null,
      rounds: [0, 1, 2, 3].map((i): Round => ({
        ...right(i, "toTarget", [3200, 2800, 1800, 1300][d] ?? 2000),
        promptKind: "matchToTarget",
      })),
    });

    // Enough more history for several Wordbook pages: one more duel each way a day.
    const bulkTarget: Round[] = [];
    const bulkBase: Round[] = [];

    for (let i = BULK_START; i < BULK_END; i++) {
      if (i < MISSED_END) {
        // Missed on 1 to 3 days, the last of them varying, so NEWEST and MOST MISSED differ.
        const missed =
          d === i % DAYS ||
          (i % 3 === 0 && d === (i + 2) % DAYS) ||
          (i % 5 === 0 && d === (i + 1) % DAYS);

        if (i < BEST_MISSED_END) {
          // Six answers: toTarget every day, toBase on two; enough for BEST too.
          bulkTarget.push(
            missed
              ? i % 4 === 0
                ? slow(i, "toTarget")
                : wrong(i, "toTarget", 10 + d)
              : right(i, "toTarget", 2200 + 20 * (i % 30)),
          );

          if (d % 2 === 0) {
            bulkBase.push(right(i, "toBase", 1900 + 20 * (i % 30)));
          }
        } else if (d === i % DAYS) {
          // Two answers on one day: one miss, one right; too few for BEST.
          bulkTarget.push(wrong(i, "toTarget", 10 + d));
          bulkBase.push(right(i, "toBase", 2100));
        }
      } else {
        // Right every time, six answers: BEST only.
        bulkTarget.push(right(i, "toTarget", 1700 + 20 * (i % 30)));

        if (d % 2 === 0) {
          bulkBase.push(right(i, "toBase", 1600 + 20 * (i % 30)));
        }
      }
    }

    // Words BULK_END on, on the last day: right once each way, so NEW has a
    // few items with a short HISTORY.
    if (d === DAYS - 1) {
      for (let i = BULK_END; i < NEW_END; i++) {
        bulkTarget.push(right(i, "toTarget", 2500));
        bulkBase.push(right(i, "toBase", 2200));
      }
    }

    duels.push({
      day: d,
      minigameId: "word-strike",
      direction: "toTarget",
      rounds: bulkTarget,
    });

    if (bulkBase.length) {
      duels.push({
        day: d,
        minigameId: "word-strike",
        direction: "toBase",
        rounds: bulkBase,
      });
    }
  }

  // Missed 5 in 10 five weeks back, one fewer each week after.
  for (let w = WEEKS_BEFORE; w >= 1; w--) {
    const rounds: Round[] = [];

    for (let i = NEW_END; i < WEEKS_END; i++) {
      rounds.push(
        (i * 7 + w) % 10 < w
          ? wrong(i, "toTarget", 1)
          : right(i, "toTarget", 2000),
      );
    }

    duels.push({
      day: -7 * w,
      minigameId: "word-strike",
      direction: "toTarget",
      rounds,
    });
  }
}

const userId = randomUUID();
const now = Date.now();
const duelRows: (typeof duel.$inferInsert)[] = [];
const played: { duelId: string; r: Round; at: Date }[] = [];

/** Each day's duels, counted, then numbered as they are written. */
const dayTotals = Map.groupBy(duels, (d) => d.day);
const perDay = new Map<number, number>();

duels.forEach((d) => {
  const id = randomUUID();
  const n = perDay.get(d.day) ?? 0;

  perDay.set(d.day, n + 1);

  // A day's duels start 10 minutes apart and its last starts 10 minutes
  // before that day's now (a duel is under 5 minutes), so none ends after now.
  const before = (dayTotals.get(d.day)?.length ?? 0) - n;
  const startedAt = new Date(
    now - (DAYS - 1 - d.day) * DAY_MS - before * 10 * 60_000,
  );
  const at = (i: number) => new Date(startedAt.getTime() + (i + 1) * 4000);

  duelRows.push({
    id,
    userId,
    packId: DEFAULT_PACK_ID,
    minigameId: d.minigameId,
    direction: d.direction,
    score: 120 * d.rounds.length,
    stageReached: 1,
    rounds: d.rounds.length,
    startedAt,
    endedAt: at(d.rounds.length),
  });
  d.rounds.forEach((r, i) => played.push({ duelId: id, r, at: at(i) }));
});
// One pass over every round in order gives what recording each duel in turn would store.
const stats = totalsByItem(played);

const token = randomBytes(24).toString("base64url");
const db = drizzle(neon(url));

// One transaction: deleting the old demo user cascades to its sessions, duels, round log and item stats.
await db.batch([
  db.delete(user).where(eq(user.email, EMAIL)),
  db
    .insert(user)
    .values({ id: userId, name: NAME, email: EMAIL, emailVerified: true }),
  db.insert(session).values({
    id: randomUUID(),
    token,
    userId,
    expiresAt: new Date(now + SESSION_DAYS * DAY_MS),
    userAgent: "dev-demo-account script",
  }),
  db.insert(duel).values(duelRows),
  db.insert(roundResult).values(
    played.map(({ duelId, r, at }) => ({
      duelId,
      userId,
      packId: DEFAULT_PACK_ID,
      ...r,
      stage: 1,
      at,
    })),
  ),
  db
    .insert(itemStat)
    .values(stats.map((t) => ({ userId, packId: DEFAULT_PACK_ID, ...t }))),
  ...(PREMIUM
    ? [
        db.insert(premium).values({
          userId,
          active: true,
          until: new Date(now + PREMIUM_DAYS * DAY_MS),
          plan: "yearly",
          store: "web",
          renews: true,
          trial: "used",
          heardAt: new Date(now),
        }),
      ]
    : []),
]);

// Signed the way Better Auth signs its cookies: token, a dot, base64 HMAC-SHA256 of the token.
const key = await crypto.subtle.importKey(
  "raw",
  new TextEncoder().encode(secret),
  { name: "HMAC", hash: "SHA-256" },
  false,
  ["sign"],
);
const signature = Buffer.from(
  await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(token)),
).toString("base64");
const value = encodeURIComponent(`${token}.${signature}`);

const missed = new Set(
  stats.filter((t) => t.wrong + t.timeouts > 0).map((t) => t.itemId),
).size;
// Each item's longest run, so the Wordbook's RUN filter and counts can be checked against it.
const logs = new Map<string, Reason[]>();

for (const { r } of [...played].reverse()) {
  const key = `${r.itemId}\u0000${r.promptKind}`;

  logs.set(key, [...(logs.get(key) ?? []), r.outcome]);
}

const longest = new Map<string, number>();

for (const [key, log] of logs) {
  const itemId = key.split("\u0000")[0];

  longest.set(itemId, Math.max(longest.get(itemId) ?? 0, missRun(log)));
}

const onRun = (n: number) =>
  [...longest.values()].filter((run) => run >= n).length;

console.log(`✓ ${NAME} (${EMAIL}): ${duels.length} duels, ${played.length} rounds, ${missed} missed items in ${DEFAULT_PACK_ID}; ${onRun(2)} on a run of 2+, ${onRun(3)} of 3+; ${PREMIUM ? "premium" : "no premium"}.

Set this cookie for localhost in the demo browser (it lasts ${SESSION_DAYS} days):
  ${COOKIE}=${value}`);
