import { DIRECTIONS } from "../../config/game.ts";
import { isPromptKind } from "../../game/minigames/shared/ids.ts";
import type { Direction, Reason } from "../../game/types.ts";
import {
  dayOf,
  isCount,
  isRecord,
  listFromJson,
} from "../../lib/jsonGuards.ts";
import { boardsFromJson } from "./boardsJson.ts";
import { byLabel, type ItemLabel, type Label, LABELS } from "./itemLabel.ts";
import type { SpeedGame, SpeedSlot, WordLanes } from "./speedLanes.ts";
import type {
  AppWordbook,
  GroupedEntry,
  WordbookDetail,
  WordbookEntry,
  WordbookGroups,
  WordbookKind,
} from "./wordbook.ts";
import type { StatsAnswer } from "./wordHistory.ts";

function kindFromJson(v: unknown): WordbookKind | null {
  if (
    !isRecord(v) ||
    !isPromptKind(v.kind) ||
    !isCount(v.right) ||
    !isCount(v.wrong) ||
    !isCount(v.timeouts) ||
    !isCount(v.run)
  ) {
    return null;
  }

  return {
    kind: v.kind,
    right: v.right,
    wrong: v.wrong,
    timeouts: v.timeouts,
    run: v.run,
  };
}

function entryFromJson(v: unknown): WordbookEntry | null {
  if (!isRecord(v) || !Array.isArray(v.kinds)) {
    return null;
  }

  const kinds = v.kinds.map(kindFromJson);
  const firstSeenAt = dayOf(v.firstSeenAt);
  const lastMissedAt = dayOf(v.lastMissedAt);

  if (
    typeof v.itemId !== "string" ||
    !isCount(v.right) ||
    !isCount(v.misses) ||
    !isCount(v.timeouts) ||
    !(v.averageMs === null || isCount(v.averageMs)) ||
    !firstSeenAt ||
    (v.lastMissedAt !== null && !lastMissedAt) ||
    kinds.some((k) => k === null)
  ) {
    return null;
  }

  return {
    itemId: v.itemId,
    kinds: kinds.filter((k) => k !== null),
    right: v.right,
    misses: v.misses,
    timeouts: v.timeouts,
    firstSeenAt,
    lastMissedAt,
    averageMs: v.averageMs,
  };
}

/** A row's label, its days back as dates; null when it doesn't read. */
function labelFromJson(v: unknown): ItemLabel | null {
  if (!isRecord(v)) {
    return null;
  }

  switch (v.label) {
    case "due": {
      const missedAt = dayOf(v.missedAt);

      return isCount(v.recall) && (v.missedAt === null || missedAt)
        ? { label: "due", recall: v.recall, missedAt }
        : null;
    }

    case "learning": {
      const due = dayOf(v.due);

      return due ? { label: "learning", due } : null;
    }

    case "new":
      return isCount(v.answers) ? { label: "new", answers: v.answers } : null;
    case "solid":
      return isCount(v.stability)
        ? { label: "solid", stability: v.stability }
        : null;
    default:
      return null;
  }
}

function groupedFromJson(v: unknown): GroupedEntry | null {
  const entry = entryFromJson(v);

  if (!entry || !isRecord(v)) {
    return null;
  }

  const label = labelFromJson(v.label);
  const lastAt = dayOf(v.lastAt);
  const nextDue = dayOf(v.nextDue);

  return label && lastAt && nextDue
    ? { ...entry, label, lastAt, nextDue, studied: v.studied === true }
    : null;
}

const countOf = (v: unknown) => (isCount(v) ? v : null);

function groupsFromJson(v: unknown): WordbookGroups | null {
  if (
    !isRecord(v) ||
    !isRecord(v.counts) ||
    !isRecord(v.groups) ||
    !isCount(v.tomorrow) ||
    typeof v.whole !== "boolean"
  ) {
    return null;
  }

  const { counts: c, groups: g } = v;
  const counts = byLabel((label) => countOf(c[label]));
  const groups = byLabel((label) => listFromJson(g[label], groupedFromJson));
  const at = dayOf(v.at);

  if (
    !at ||
    counts.due === null ||
    counts.learning === null ||
    counts.new === null ||
    counts.solid === null ||
    !groups.due ||
    !groups.learning ||
    !groups.new ||
    !groups.solid
  ) {
    return null;
  }

  return {
    counts: {
      due: counts.due,
      learning: counts.learning,
      new: counts.new,
      solid: counts.solid,
    },
    tomorrow: v.tomorrow,
    groups: {
      due: groups.due,
      learning: groups.learning,
      new: groups.new,
      solid: groups.solid,
    },
    whole: v.whole,
    at,
  };
}

/** The mobile app's Wordbook route's answer, the groups' days back as dates; null when it doesn't read. */
export function appWordbookFromJson(v: unknown): AppWordbook | null {
  if (!isRecord(v)) {
    return null;
  }

  const boards = boardsFromJson(v.boards);
  const book = groupsFromJson(v.book);

  return (
    boards &&
    book && {
      book,
      boards,
      missed: isCount(v.missed) ? v.missed : null,
    }
  );
}

const REASONS = [
  "correct",
  "wrong",
  "timeout",
] as const satisfies readonly Reason[];

const isReason = (v: unknown): v is Reason => REASONS.some((r) => r === v);

const isDirection = (v: unknown): v is Direction | null =>
  v === null || DIRECTIONS.some((d) => d === v);

const isLabel = (v: unknown): v is Label => LABELS.some((l) => l === v);

function answerFromJson(v: unknown): StatsAnswer | null {
  const at = isRecord(v) ? dayOf(v.at) : null;

  if (
    !isRecord(v) ||
    !at ||
    typeof v.minigame !== "string" ||
    !isDirection(v.direction) ||
    !isReason(v.outcome) ||
    !(v.answerMs === null || isCount(v.answerMs))
  ) {
    return null;
  }

  return {
    at,
    minigame: v.minigame,
    direction: v.direction,
    outcome: v.outcome,
    answerMs: v.answerMs,
  };
}

const isGameCounts = (
  v: unknown,
): v is Omit<SpeedGame, "typicalMs" | "slots"> & Record<string, unknown> =>
  isRecord(v) &&
  typeof v.minigame === "string" &&
  isDirection(v.direction) &&
  isCount(v.right) &&
  isCount(v.total) &&
  typeof v.weak === "boolean";

const isSpeed = (v: unknown): v is number | null => v === null || isCount(v);

const slotOf = (v: unknown): SpeedSlot | null =>
  isRecord(v) && isSpeed(v.typicalMs) && isCount(v.misses)
    ? { typicalMs: v.typicalMs, misses: v.misses }
    : null;

function laneGameFromJson(v: unknown): SpeedGame | null {
  const slots = isRecord(v) ? listFromJson(v.slots, slotOf) : null;

  return isGameCounts(v) && slots && isSpeed(v.typicalMs)
    ? {
        minigame: v.minigame,
        direction: v.direction,
        right: v.right,
        total: v.total,
        weak: v.weak,
        typicalMs: v.typicalMs,
        slots,
      }
    : null;
}

function lanesFromJson(v: unknown): WordLanes | null {
  const at = isRecord(v) ? dayOf(v.at) : null;
  const firstDay = isRecord(v) ? dayOf(v.firstDay) : null;
  const games = isRecord(v) ? listFromJson(v.games, laneGameFromJson) : null;

  return at && firstDay && games ? { at, firstDay, games } : null;
}

const lockedGameFromJson = (v: unknown) =>
  isRecord(v) && typeof v.minigame === "string" && isDirection(v.direction)
    ? { minigame: v.minigame, direction: v.direction }
    : null;

/** The word stats route's answer, an opened row's stats, its days back as dates; null when it doesn't read. */
export function wordStatsFromJson(v: unknown): WordbookDetail | null {
  const answers = isRecord(v) ? listFromJson(v.answers, answerFromJson) : null;
  const firstSeenAt = isRecord(v) ? dayOf(v.firstSeenAt) : null;
  const lanes = isRecord(v) ? lanesFromJson(v.lanes) : null;
  const locked = isRecord(v) && isRecord(v.locked) ? v.locked : null;
  const lockedGames = locked && listFromJson(locked.games, lockedGameFromJson);

  if (
    !isRecord(v) ||
    !answers ||
    !firstSeenAt ||
    !(v.label === null || isLabel(v.label)) ||
    !lanes ||
    !isCount(v.rightInARow) ||
    !(v.recall === null || isCount(v.recall)) ||
    !isCount(v.right) ||
    !isCount(v.total) ||
    (locked && !lockedGames)
  ) {
    return null;
  }

  return {
    rightInARow: v.rightInARow,
    recall: v.recall,
    right: v.right,
    total: v.total,
    firstSeenAt,
    label: v.label,
    answers,
    lanes,
    ...(lockedGames && { locked: { games: lockedGames } }),
  };
}
