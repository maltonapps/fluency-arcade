/**
 * The daily challenge's pure rules: the run check, the UTC day and the
 * streak. Both apps and the server read them here, so they can't count
 * different runs. The day's set and its rounds are in `./dailySet.ts`.
 */
import { DAILY_ITEMS } from "../../config/game.ts";
import type { DuelState } from "../../game/duel.ts";
import type { LanguagePack } from "../../packs/types.ts";
import { dailyItems } from "./dailySet.ts";

/**
 * How far the server's clock is ahead of the device's (ms, negative when
 * behind), from a response's `Date` header read at `deviceNow`: the day
 * changes by the server's clock, so an app counts down on it. 0 without a
 * date it can read.
 */
export function clockAhead(
  serverDate: string | null,
  deviceNow: number,
): number {
  const server = serverDate == null ? NaN : Date.parse(serverDate);

  return Number.isNaN(server) ? 0 : server - deviceNow;
}

const DAY_MS = 24 * 60 * 60 * 1000;

/** The UTC calendar day ("2026-12-01"): the day changes at 00:00 UTC for everyone. */
export function utcDay(now: Date): string {
  return now.toISOString().slice(0, 10);
}

/** The UTC day before `day`. */
export function dayBefore(day: string): string {
  return utcDay(new Date(Date.parse(`${day}T00:00:00Z`) - DAY_MS));
}

/** Milliseconds until the next UTC midnight, when a new challenge starts. */
export function msUntilNextDay(now: Date): number {
  return Date.parse(`${utcDay(now)}T00:00:00Z`) + DAY_MS - now.getTime();
}

/** Whole seconds until the next UTC midnight, rounded up: a daily status's cache lifetime. */
export function secondsUntilNextDay(now: Date): number {
  return Math.ceil(msUntilNextDay(now) / 1000);
}

/** A day on DAILY DONE's seven-day strip: in the streak, today, still to come, or not played. */
export type WeekDay = "lit" | "now" | "later" | "off";

/**
 * DAILY DONE's seven-day strip, Monday first, for a streak that counts
 * `day` (UTC): today, the streak's earlier days this week lit, the days
 * after today still to come.
 */
export function weekStrip(day: string, streak: number): WeekDay[] {
  // getUTCDay counts from Sunday; the strip starts on Monday.
  const today = (new Date(`${day}T00:00:00Z`).getUTCDay() + 6) % 7;

  return Array.from({ length: 7 }, (_, i) => {
    if (i === today) {
      return "now";
    }

    if (i > today) {
      return "later";
    }

    return today - i < streak ? "lit" : "off";
  });
}

/**
 * Hours and whole minutes, rounded up, left in the UTC `day`: DAILY DONE's
 * NEXT DAILY IN. Null once that day is over and the next daily is open.
 */
export function timeLeftInDay(
  day: string,
  now: Date,
): { hours: number; minutes: number } | null {
  const ms = Date.parse(`${day}T00:00:00Z`) + DAY_MS - now.getTime();

  if (ms <= 0) {
    return null;
  }

  const minutes = Math.ceil(ms / 60_000);

  return { hours: Math.floor(minutes / 60), minutes: minutes % 60 };
}

/**
 * The number of the daily item on screen, 1 to the set's size: the one
 * being asked, or the one just answered while its band shows and at the end.
 */
export function dailyItemNumber(
  state: Pick<DuelState, "dailyTotal" | "rounds" | "phase">,
): number {
  const asking = state.phase !== "resolving" && state.phase !== "gameOver";

  return Math.min(
    state.rounds.length + (asking ? 1 : 0),
    state.dailyTotal ?? 0,
  );
}

/** The parts of a sent duel that decide whether it is a valid daily run. */
export interface DailyRunCheck {
  minigameId: string;
  /** Each round's prompt kind, in order. */
  promptKinds: readonly string[];
  itemIds: readonly string[];
}

/** The minigame a daily challenge is played as: its meaning picked from four. */
const DAILY_MINIGAME = "multiple-choice";

/** Whether the duel is played as a daily is: the daily's minigame, every round target to base. */
const isDailyQuiz = (run: DailyRunCheck): boolean =>
  run.minigameId === DAILY_MINIGAME &&
  run.promptKinds.every((kind) => kind === "toBase");

/** Whether the duel is the daily quiz, every round target to base, asked over the day's set in order as far as it got. */
export function isDailyRun(
  run: DailyRunCheck,
  pack: LanguagePack,
  day: string,
): boolean {
  const set = dailyItems(pack, day);

  return (
    isDailyQuiz(run) &&
    run.itemIds.length <= set.length &&
    run.itemIds.every((id, i) => id === set[i].id)
  );
}

/**
 * Whether a duel sent late (#1476) can be a daily run. Words added to the
 * pack since it was played change the set of past days too, so its items
 * aren't compared with the set: only that they could be one, none twice.
 */
export const isLateDailyRun = (run: DailyRunCheck): boolean =>
  isDailyQuiz(run) &&
  run.itemIds.length <= DAILY_ITEMS &&
  new Set(run.itemIds).size === run.itemIds.length;

/**
 * The day a valid daily run counts for: only when it was dealt `today`, the
 * UTC day it ended on, and asked every item, win or lose. A run that crossed
 * midnight is plain history.
 */
export function completedDay(
  run: DailyRunCheck & { day: string },
  pack: LanguagePack,
  today: string,
): string | null {
  return run.day === today &&
    run.itemIds.length === dailyItems(pack, today).length
    ? today
    : null;
}

/** What an account keeps per pack: its last completed UTC day and the run ending on it. */
export interface StreakRow {
  lastDay: string;
  current: number;
}

/** Whole days from `from` to `to`, negative when `to` is the earlier one. */
const daysBetween = (from: string, to: string) =>
  (Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / DAY_MS;

/**
 * The streak after completing `day`: one more the day after the last one, 1
 * again after a missed day, unchanged on a second completion the same day. A
 * daily sent late (#1476) can come before the last day: the day just before
 * the run adds one to it, any other changes nothing. `keepStreak` in the web
 * app's `packages/server/src/duelWrite.ts` does the same in SQL.
 */
export function streakAfter(row: StreakRow | null, day: string): StreakRow {
  if (!row) {
    return { lastDay: day, current: 1 };
  }

  const ahead = daysBetween(row.lastDay, day);

  if (ahead > 0) {
    return { lastDay: day, current: ahead === 1 ? row.current + 1 : 1 };
  }

  return ahead === -row.current ? { ...row, current: row.current + 1 } : row;
}

/** The streak to show on `today`: still alive if completed today or yesterday, else 0. */
export function shownStreak(row: StreakRow | null, today: string): number {
  return row && (row.lastDay === today || row.lastDay === dayBefore(today))
    ? row.current
    : 0;
}

/** Where an account stands today in one pack's daily challenge. */
export interface DailyStatus {
  /** The UTC day of the set to play. */
  day: string;
  streak: number;
  doneToday: boolean;
}

/** Whether a server's answer is a daily status: the mobile app checks what its route sent. */
export function isDailyStatus(value: unknown): value is DailyStatus {
  return (
    value !== null &&
    typeof value === "object" &&
    "day" in value &&
    typeof value.day === "string" &&
    "streak" in value &&
    typeof value.streak === "number" &&
    "doneToday" in value &&
    typeof value.doneToday === "boolean"
  );
}

/** Where an account stands now, from its streak row in the pack (null if it never completed a challenge). */
export function dailyStatusOf(row: StreakRow | null, now: Date): DailyStatus {
  const day = utcDay(now);

  return {
    day,
    streak: shownStreak(row, day),
    doneToday: row?.lastDay === day,
  };
}

/**
 * What the account menu's DAILY row shows: disabled with DONE once today's
 * daily is done, else a link with the streak's day (none without a streak).
 */
export type MenuDaily = { done: true } | { done: false; streak: number | null };

/** The account menu's DAILY row, from the same status the hub's DAILY card reads. */
export function menuDaily({ doneToday, streak }: DailyStatus): MenuDaily {
  return doneToday ? { done: true } : { done: false, streak: streak || null };
}

/**
 * The status the hub's DAILY card shows: the account's own, or, on a day the
 * pack has no daily set, a streak of 0 with nothing done, so the card stays
 * in place. Null for a guest either way.
 */
export function hubDailyStatus(
  status: DailyStatus | null,
  hasDaily: boolean,
): DailyStatus | null {
  if (hasDaily || !status) {
    return status;
  }

  return { ...status, streak: 0, doneToday: false };
}
