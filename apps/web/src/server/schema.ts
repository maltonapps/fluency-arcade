/**
 * Database schema. The first four tables are Better Auth's (user, session,
 * account, verification) and must keep these field names; then game data
 * owned by an account (ADR 0006, ADR 0008 for word history); last the challenge ratings every account's answers move (ADR 0024).
 */
import { ANSWER_BY } from "@fluency-arcade/core/config/game";
import {
  PREMIUM_PERIODS,
  PREMIUM_STORES,
} from "@fluency-arcade/core/features/premium/premium";
import type { TrainingSet } from "@fluency-arcade/core/features/training/training";
import { RATINGS } from "@fluency-arcade/core/game/fsrs/cardOf";
import type {
  Direction,
  PromptKind,
  Reason,
} from "@fluency-arcade/core/game/types";
import { sql } from "drizzle-orm";
import {
  bigserial,
  boolean,
  date,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

export const DIRECTIONS = [
  "toTarget",
  "toBase",
] as const satisfies readonly Direction[];
export const PROMPT_KINDS = [
  ...DIRECTIONS,
  "gap",
  "matchToTarget",
  "matchToBase",
  "typing",
] as const satisfies readonly PromptKind[];
/** A round's outcome for the player: the duel's reason (correct, wrong, timeout). */
export const OUTCOMES = [
  "correct",
  "wrong",
  "timeout",
] as const satisfies readonly Reason[];
/** How an account's recorded game was played: on its own (solo, daily, practice), against a bot (bot games were removed in #525; their old rows still read), or a story game (#594). */
export const DUEL_MODES = ["solo", "bot", "story"] as const;
/** The account's one free trial: not taken, running now, or over. */
const PREMIUM_TRIALS = ["unused", "on", "used"] as const;

const createdAt = () => timestamp("created_at").notNull().defaultNow();
const updatedAt = () =>
  timestamp("updated_at")
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date());

export const user = pgTable(
  "user",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    email: text("email").notNull().unique(),
    emailVerified: boolean("email_verified").notNull().default(false),
    image: text("image"),
    /**
     * The account's username (a Better Auth additional field), unique ignoring
     * case. Null only until an account made before usernames first reads it.
     */
    username: text("username"),
    /** The **player language** the account set in I SPEAK (#1059); null follows the browser's language. */
    playerLang: text("player_lang"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [uniqueIndex("user_username_lower_idx").on(sql`lower(${t.username})`)],
);

export const session = pgTable(
  "session",
  {
    id: text("id").primaryKey(),
    expiresAt: timestamp("expires_at").notNull(),
    token: text("token").notNull().unique(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
  },
  (t) => [index("session_user_id_idx").on(t.userId)],
);

export const account = pgTable(
  "account",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at"),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at"),
    scope: text("scope"),
    password: text("password"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("account_user_id_idx").on(t.userId)],
);

export const verification = pgTable(
  "verification",
  {
    id: text("id").primaryKey(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: timestamp("expires_at").notNull(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("verification_identifier_idx").on(t.identifier)],
);

/** An account's best score, per language pack and minigame. */
export const bestScore = pgTable(
  "best_score",
  {
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    packId: text("pack_id").notNull(),
    minigameId: text("minigame_id").notNull(),
    score: integer("score").notNull(),
    updatedAt: updatedAt(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.packId, t.minigameId] })],
);

/**
 * An account's daily challenge streak in one language pack: the last UTC day
 * it completed the challenge, the run of days ending there, and its longest.
 */
export const dailyStreak = pgTable(
  "daily_streak",
  {
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    packId: text("pack_id").notNull(),
    lastDay: date("last_day", { mode: "string" }).notNull(),
    current: integer("current").notNull(),
    best: integer("best").notNull(),
    updatedAt: updatedAt(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.packId] })],
);

const userId = () =>
  text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" });

/** One finished or abandoned duel played by an account. */
export const duel = pgTable(
  "duel",
  {
    id: uuid("id").primaryKey(),
    userId: userId(),
    packId: text("pack_id").notNull(),
    minigameId: text("minigame_id").notNull(),
    /** Null for minigames without a direction. */
    direction: text("direction", { enum: DIRECTIONS }),
    /** Rows from before modes were kept are solo. */
    mode: text("mode", { enum: DUEL_MODES }).notNull().default("solo"),
    score: integer("score").notNull(),
    stageReached: integer("stage_reached").notNull(),
    rounds: integer("rounds").notNull(),
    startedAt: timestamp("started_at").notNull(),
    endedAt: timestamp("ended_at").notNull(),
    /** A story game's scene (mode `story`, #594); null for every other duel. */
    sceneId: text("scene_id"),
    /** How its answers were given (#1210): typed, picked or built; null where it doesn't apply, and for duels from before it was kept. */
    answerBy: text("answer_by", { enum: ANSWER_BY }),
  },
  (t) => [index("duel_user_id_ended_at_idx").on(t.userId, t.endedAt)],
);

/** The round log: every round an account played. Append-only. */
export const roundResult = pgTable(
  "round_result",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    duelId: uuid("duel_id")
      .notNull()
      .references(() => duel.id, { onDelete: "cascade" }),
    userId: userId(),
    packId: text("pack_id").notNull(),
    itemId: text("item_id").notNull(),
    promptId: text("prompt_id").notNull(),
    promptKind: text("prompt_kind", { enum: PROMPT_KINDS }).notNull(),
    outcome: text("outcome", { enum: OUTCOMES }).notNull(),
    /** What the player typed or picked; null on a timeout. */
    given: text("given"),
    /** Null on a timeout. */
    answerMs: integer("answer_ms"),
    stage: integer("stage").notNull(),
    at: timestamp("at").notNull(),
    /** A flashcard's rating (#764); null for every game's round. */
    rating: text("rating", { enum: RATINGS }),
  },
  (t) => [
    index("round_result_user_item_idx").on(t.userId, t.packId, t.itemId),
    index("round_result_user_at_idx").on(t.userId, t.at),
  ],
);

/** Item stats: running totals per item and prompt kind, rebuildable from the round log. */
export const itemStat = pgTable(
  "item_stat",
  {
    userId: userId(),
    packId: text("pack_id").notNull(),
    itemId: text("item_id").notNull(),
    promptKind: text("prompt_kind", { enum: PROMPT_KINDS }).notNull(),
    right: integer("right").notNull().default(0),
    wrong: integer("wrong").notNull().default(0),
    timeouts: integer("timeouts").notNull().default(0),
    /** Right answers in a row, reset by a wrong answer or timeout. */
    streak: integer("streak").notNull().default(0),
    lastOutcome: text("last_outcome", { enum: OUTCOMES }).notNull(),
    firstSeenAt: timestamp("first_seen_at").notNull(),
    lastSeenAt: timestamp("last_seen_at").notNull(),
    lastMissedAt: timestamp("last_missed_at"),
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.packId, t.itemId, t.promptKind] }),
  ],
);

/**
 * An account's **premium**, one row once it has had a subscription or free
 * trial (ADR 0040). Read only through `readPremium`.
 */
export const premium = pgTable("premium", {
  userId: text("user_id")
    .primaryKey()
    .references(() => user.id, { onDelete: "cascade" }),
  /** False once refunded, whatever `until` says; a cancelled one stays true. */
  active: boolean("active").notNull(),
  /** When the paid time or free trial runs out. */
  until: timestamp("until").notNull(),
  plan: text("plan", { enum: PREMIUM_PERIODS }).notNull(),
  store: text("store", { enum: PREMIUM_STORES }).notNull(),
  /** False once cancelled: it ends at `until`. */
  renews: boolean("renews").notNull(),
  trial: text("trial", { enum: PREMIUM_TRIALS }).notNull(),
  /** When we last heard about it from whoever keeps track of payments. */
  heardAt: timestamp("heard_at").notNull(),
});

/**
 * An account's **daily trainings** (#1436), one per pack and UTC day once
 * started: the sets as dealt, each with its result once it is finished.
 */
export const training = pgTable(
  "training",
  {
    userId: userId(),
    packId: text("pack_id").notNull(),
    day: date("day", { mode: "string" }).notNull(),
    sets: jsonb("sets").$type<TrainingSet[]>().notNull(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.packId, t.day] })],
);

/**
 * An account's done **word lessons** (#1480, ADR 0042), one row each:
 * `lesson` is its number in the topic, from 1.
 */
export const lessonDone = pgTable(
  "lesson_done",
  {
    userId: userId(),
    packId: text("pack_id").notNull(),
    topic: text("topic").notNull(),
    lesson: integer("lesson").notNull(),
    addedAt: timestamp("added_at").notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.packId, t.topic, t.lesson] })],
);

/**
 * Challenge ratings: how hard each challenge (an item asked in one prompt
 * kind) is in its pack, an Elo rating moved by every account's answers
 * (ADR 0024). Belongs to no account; a challenge with no row reads its seed.
 */
export const challengeRating = pgTable(
  "challenge_rating",
  {
    packId: text("pack_id").notNull(),
    itemId: text("item_id").notNull(),
    promptKind: text("prompt_kind", { enum: PROMPT_KINDS }).notNull(),
    rating: integer("rating").notNull(),
    /** Rounds counted into the rating; K falls as it grows. */
    answers: integer("answers").notNull(),
    updatedAt: updatedAt(),
  },
  (t) => [primaryKey({ columns: [t.packId, t.itemId, t.promptKind] })],
);
