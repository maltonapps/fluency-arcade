import type { DailyStatus } from "@fluency-arcade/core/features/daily/daily";
import type { DuelRecord } from "@fluency-arcade/core/features/duel/duelSchema";
import type { MissedLists } from "@fluency-arcade/core/features/study/missedLists";
import type { DueCard } from "@fluency-arcade/core/game/fsrs/dueCards";
import type { PromptKind } from "@fluency-arcade/core/game/types";

import { recordDuel } from "@/server/history";
import { loadDaily, loadDueCards, loadMissedLists } from "@/server/reads";

import { sendsDuel } from "../account/accountProgress";
import {
  type OfferedBest,
  playingAccount,
  saveBest,
} from "../account/progress";

/** A random v4 uuid; crypto.randomUUID needs a secure context, which a LAN address isn't. */
export function newDuelId(): string {
  if (typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }

  const b = crypto.getRandomValues(new Uint8Array(16));

  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const h = [...b].map((x) => x.toString(16).padStart(2, "0")).join("");

  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

/** Duels on their way to word history; the missed list waits for them. */
const sending = new Set<Promise<boolean>>();

/** Resolves once every duel still being sent is in word history. */
export async function duelsSent(): Promise<void> {
  await Promise.all(sending);
}

/**
 * The account's missed items for these prompt kinds, in one read (null for a
 * guest), once any duel still being sent is in, so a duel just left counts.
 */
async function loadMissed(
  packId: string,
  promptKinds: readonly PromptKind[],
): Promise<MissedLists | null> {
  await duelsSent();

  return loadMissedLists(packId, promptKinds);
}

/**
 * `loadMissed`, or undefined when the read failed (offline). Hooks call this
 * rather than catching themselves: the React Compiler skips a hook with
 * conditionals inside a try block.
 */
export async function loadMissedOrOffline(
  packId: string,
  promptKinds: readonly PromptKind[],
): Promise<MissedLists | null | undefined> {
  try {
    return await loadMissed(packId, promptKinds);
  } catch {
    return undefined;
  }
}

/**
 * The account's due cards in this pack, most at risk first (null for a
 * guest), once any duel still being sent is in; undefined when the read
 * failed (offline). Hooks call this rather than catching themselves, as
 * `loadMissedOrOffline`.
 */
export async function loadDueOrOffline(
  packId: string,
): Promise<DueCard[] | null | undefined> {
  try {
    await duelsSent();

    return await loadDueCards(packId);
  } catch {
    return undefined;
  }
}

/** The account's daily challenge status (null for a guest), once any duel still being sent is in, so a run just finished counts. */
export async function loadDailyStatus(
  packId: string,
): Promise<DailyStatus | null> {
  await duelsSent();

  return loadDaily(packId);
}

/**
 * Send a duel already shaped as word history keeps it (ADR 0008). A guest
 * sends nothing, and a duel with no rounds isn't kept. Never rejects.
 */
export const sendRecord = (record: DuelRecord) =>
  sendGame(playingAccount(), record, null);

/**
 * Send a finished or abandoned game to the account: its duel for word history
 * (ADR 0008; null for a game that keeps none, and not sent for a guest or
 * with no rounds), then its score as the account's best (null when it can't
 * be one). `account` is the one it was played as (null for a guest, who sends
 * nothing): the server refuses it for any other. Sent again after a failure,
 * the duel's id keeps it to one. Never rejects: false when some of it wasn't
 * saved.
 */
export function sendGame(
  account: string | null,
  record: DuelRecord | null,
  best: OfferedBest | null,
): Promise<boolean> {
  const duel =
    record && sendsDuel(account, record.rounds.length) ? record : null;

  if (account === null || (!duel && !best)) {
    return Promise.resolve(true);
  }

  const sent = deliver(account, duel, best);

  void track(sent);

  return sent;
}

async function deliver(
  account: string,
  duel: DuelRecord | null,
  best: OfferedBest | null,
): Promise<boolean> {
  try {
    return (
      (!duel || (await recordDuel(account, duel))) &&
      (!best || (await saveBest(account, best)))
    );
  } catch {
    // Offline: game over says the game wasn't saved, with TRY AGAIN.
    return false;
  }
}

/** Holds a send in `sending` until it has ended; `deliver` never rejects. */
async function track(sent: Promise<boolean>) {
  sending.add(sent);
  await sent;
  sending.delete(sent);
}
