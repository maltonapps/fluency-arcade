import { isCount, isRecord } from "../../lib/jsonGuards.ts";
import { TOPICS } from "../../packs/topics.ts";
import type { DueItem } from "./dueToday.ts";
import { FOCUS_KINDS, type FocusKind } from "./focusKinds.ts";
import type { MixedPair } from "./mixedUp.ts";
import type { ProgressWeek } from "./progressWeeks.ts";
import type { TroubleWord } from "./troubleWords.ts";
import type { WeakTopic } from "./weakestTopic.ts";
import { WEAK_WAYS, type WeakWay } from "./weakWay.ts";
import {
  type FocusToday,
  type LockedFindings,
  type SlowWords,
  WEAK_SPOTS,
  type WordbookBoards,
} from "./wordbook.ts";

const isFocusKind = (v: unknown): v is FocusKind =>
  FOCUS_KINDS.some((k) => k === v);

const isWeek = (v: unknown): v is ProgressWeek =>
  isRecord(v) && isCount(v.solid) && (v.right === null || isCount(v.right));

const isDueItem = (v: unknown): v is DueItem =>
  isRecord(v) &&
  typeof v.itemId === "string" &&
  typeof v.recall === "number" &&
  (v.missKind === null || isFocusKind(v.missKind));

const isTroubleWord = (v: unknown): v is TroubleWord =>
  isRecord(v) &&
  typeof v.itemId === "string" &&
  isCount(v.right) &&
  isCount(v.total) &&
  isCount(v.missedLast);

const isWeakTopic = (v: unknown): v is WeakTopic =>
  isRecord(v) &&
  TOPICS.some((topic) => topic === v.topic) &&
  isCount(v.solid) &&
  isCount(v.total);

const isPercent = (v: unknown) => isCount(v) && v <= 100;

const isWeakWay = (v: unknown): v is WeakWay =>
  isRecord(v) &&
  WEAK_WAYS.some((way) => way === v.way) &&
  isPercent(v.right) &&
  isPercent(v.rest);

const isMixedPair = (v: unknown): v is MixedPair =>
  isRecord(v) &&
  Array.isArray(v.itemIds) &&
  v.itemIds.length === 2 &&
  v.itemIds.every((id) => typeof id === "string") &&
  isCount(v.times);

const isSlowWords = (v: unknown): v is SlowWords =>
  isRecord(v) &&
  isCount(v.count) &&
  isRecord(v.slowest) &&
  typeof v.slowest.itemId === "string" &&
  typeof v.slowest.typicalMs === "number";

/** What is locked, a spot this core doesn't know left out; null when it doesn't read. */
function lockedFromJson(v: unknown): LockedFindings | null {
  if (!isRecord(v) || !isCount(v.trouble) || !Array.isArray(v.spots)) {
    return null;
  }

  const sent: unknown[] = v.spots;

  return {
    trouble: v.trouble,
    spots: WEAK_SPOTS.filter((spot) => sent.includes(spot)),
  };
}

/** The parts a server from before them leaves out: TRIPS YOU UP (#1211), MIXED UP and RIGHT BUT SLOW (#1212), and what is locked (#1435). */
type Later = "weakWay" | "mixedUp" | "slow" | "locked";

/** What to work on but its later parts (`Later`). */
const isTodayRest = (
  v: unknown,
): v is Omit<FocusToday, Later> & Partial<Record<Later, unknown>> =>
  isRecord(v) &&
  Array.isArray(v.due) &&
  v.due.every(isDueItem) &&
  isCount(v.answerMs) &&
  Array.isArray(v.trouble) &&
  v.trouble.every(isTroubleWord) &&
  (v.weakTopic === null || isWeakTopic(v.weakTopic));

/**
 * What to work on, a later part sent null, not at all, or in a shape this core
 * doesn't know (a way a later release adds) read as none, so only that
 * part is left out; undefined when the rest doesn't read.
 */
function todayFromJson(v: unknown): FocusToday | undefined {
  if (!isTodayRest(v)) {
    return undefined;
  }

  const { locked: sent, ...rest } = v;
  const locked = lockedFromJson(sent);

  return {
    ...rest,
    weakWay: isWeakWay(v.weakWay) ? v.weakWay : null,
    mixedUp: isMixedPair(v.mixedUp) ? v.mixedUp : null,
    slow: isSlowWords(v.slow) ? v.slow : null,
    ...(locked && { locked }),
  };
}

/** PROGRESS and the findings as the mobile app's Wordbook route sends them; null when they don't read. */
export function boardsFromJson(v: unknown): WordbookBoards | null {
  if (!isRecord(v) || !Array.isArray(v.weeks) || !v.weeks.every(isWeek)) {
    return null;
  }

  if (v.today === null) {
    return { weeks: v.weeks, today: null };
  }

  const today = todayFromJson(v.today);

  return today ? { weeks: v.weeks, today } : null;
}
