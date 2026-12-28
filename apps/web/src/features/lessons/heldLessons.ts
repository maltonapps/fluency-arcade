import {
  joinLessons,
  type LessonsDone,
  lessonsDoneKey,
  parseLessonsDone,
  withLessonDone,
  withoutLessons,
} from "@fluency-arcade/core/features/lessons/lessonsDone";
import { listPacks } from "@fluency-arcade/core/packs/index";
import type { Topic } from "@fluency-arcade/core/packs/topics";

/*
 * The lessons done in this browser and not yet on an account (#1480, ADR
 * 0042), stored per pack: a guest's with no name, and an account's own under
 * its id until they are sent (`lessonsDoneKey`). Hand-rolled as
 * `storedSetting` is, and for the same reason: browser storage has no change
 * event in its own tab, and `useSyncExternalStore` needs a subscribe.
 * `storedSetting` itself holds one of a few fixed values under one key.
 */

/** The subscribers `useSyncExternalStore` needs. */
const listeners = new Set<() => void>();
/**
 * What storage refused to write this page load, by key (null for a removal).
 * Only then: another tab may have changed what storage holds, so it is read
 * each time.
 */
const refused = new Map<string, string | null>();
/**
 * What each account was sent this page load, by account and pack. A page
 * rendered before the send doesn't have these lessons yet, and the browser no
 * longer holds them: without this their squares would empty until it renders
 * again.
 */
const sent = new Map<string, LessonsDone>();

const sentKey = (account: string, packId: string) => `${account}/${packId}`;

function read(key: string): LessonsDone {
  const kept = refused.get(key);

  if (kept !== undefined) {
    return parseLessonsDone(kept);
  }

  try {
    return parseLessonsDone(window.localStorage.getItem(key));
  } catch {
    // Blocked storage: nothing was kept.
    return {};
  }
}

/**
 * The pack's done lessons this browser knows of for an account (null for a
 * guest): those with no name, its own unsent ones and those sent this page
 * load. As a string, so an unchanged one is the same to
 * `useSyncExternalStore`.
 */
export function readDoneHere(account: string | null, packId: string): string {
  const unnamed = read(lessonsDoneKey(packId));

  if (account === null) {
    return JSON.stringify(unnamed);
  }

  return JSON.stringify(
    joinLessons(
      joinLessons(unnamed, read(lessonsDoneKey(packId, account))),
      sent.get(sentKey(account, packId)) ?? {},
    ),
  );
}

export function subscribeHeld(onChange: () => void) {
  listeners.add(onChange);

  // Another tab finished or sent a lesson: its value is the newer one.
  const onStorage = (e: StorageEvent) => {
    if (e.key != null) {
      refused.delete(e.key);
    }

    onChange();
  };

  window.addEventListener("storage", onStorage);

  return () => {
    listeners.delete(onChange);
    window.removeEventListener("storage", onStorage);
  };
}

function write(key: string, done: LessonsDone) {
  const value = Object.keys(done).length > 0 ? JSON.stringify(done) : null;

  try {
    if (value === null) {
      window.localStorage.removeItem(key);
    } else {
      window.localStorage.setItem(key, value);
    }

    refused.delete(key);
  } catch {
    // Private window or blocked storage: the lesson stays done until the page closes.
    refused.set(key, value);
  }

  for (const l of listeners) {
    l();
  }
}

/** Holds a lesson just finished, for the account that did it (null for a guest). */
export function holdLesson(
  account: string | null,
  packId: string,
  topic: Topic,
  n: number,
) {
  const key = lessonsDoneKey(packId, account);

  write(key, withLessonDone(read(key), topic, n));
}

/**
 * Sends the account the lessons this browser holds with no name and its own,
 * in any pack, through `add`, then takes off exactly what was sent: a lesson
 * finished during the send stays for the next one. Another account's stay for
 * it. Safe to run twice at once, as the server keeps a lesson once.
 */
export async function sendHeld(
  account: string,
  add: (account: string, packId: string, done: LessonsDone) => Promise<boolean>,
): Promise<void> {
  const stored = listPacks().flatMap(({ id }) => [
    { id, key: lessonsDoneKey(id) },
    { id, key: lessonsDoneKey(id, account) },
  ]);

  for (const { id, key } of stored) {
    const done = read(key);

    if (Object.keys(done).length === 0) {
      continue;
    }

    try {
      if (!(await add(account, id, done))) {
        // Another account has signed in since: they stay held.
        return;
      }
    } catch {
      // Offline: they stay held, and are sent the next time.
      return;
    }

    const before = sent.get(sentKey(account, id)) ?? {};

    sent.set(sentKey(account, id), joinLessons(before, done));
    write(key, withoutLessons(read(key), done));
  }
}
