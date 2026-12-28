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
 * 0042), one stored value per pack: all of a guest's, and an account's until
 * they are sent. Hand-rolled as `storedSetting` is, and for the same reason:
 * browser storage has no change event in its own tab, and
 * `useSyncExternalStore` needs a subscribe. `storedSetting` itself holds one
 * of a few fixed values under one key.
 */

/** The subscribers `useSyncExternalStore` needs. */
const listeners = new Set<() => void>();
/** What was written this page load, by key (null once removed), kept in case storage refuses the write. */
const written = new Map<string, string | null>();
/**
 * What each account was sent this page load, by account and pack. A page
 * rendered before the send doesn't have these lessons yet, and the browser no
 * longer holds them: without this their squares would empty until it renders
 * again.
 */
const sent = new Map<string, string>();

const sentKey = (account: string, packId: string) => `${account}/${packId}`;

/** The pack's held lessons as stored; null when there are none. */
export function readHeld(packId: string): string | null {
  const key = lessonsDoneKey(packId);
  const kept = written.get(key);

  if (kept !== undefined) {
    return kept;
  }

  try {
    return window.localStorage.getItem(key);
  } catch {
    // Blocked storage: nothing was kept.
    return null;
  }
}

/** The pack's lessons sent to the account this page load, as `readHeld` gives the held ones; null for a guest. */
export const readSent = (
  account: string | null,
  packId: string,
): string | null =>
  account === null ? null : (sent.get(sentKey(account, packId)) ?? null);

export function subscribeHeld(onChange: () => void) {
  listeners.add(onChange);

  // Another tab finished or sent a lesson: its value is the newer one.
  const onStorage = (e: StorageEvent) => {
    if (e.key != null) {
      written.delete(e.key);
    }

    onChange();
  };

  window.addEventListener("storage", onStorage);

  return () => {
    listeners.delete(onChange);
    window.removeEventListener("storage", onStorage);
  };
}

function write(packId: string, done: LessonsDone) {
  const key = lessonsDoneKey(packId);
  const value = Object.keys(done).length > 0 ? JSON.stringify(done) : null;

  written.set(key, value);

  try {
    if (value === null) {
      window.localStorage.removeItem(key);
    } else {
      window.localStorage.setItem(key, value);
    }
  } catch {
    // Private window or blocked storage: the lesson stays done until the page closes.
  }

  for (const l of listeners) {
    l();
  }
}

/** Holds a lesson just finished. */
export function holdLesson(packId: string, topic: Topic, n: number) {
  write(packId, withLessonDone(parseLessonsDone(readHeld(packId)), topic, n));
}

/**
 * Sends the account every lesson this browser holds, in any pack, through
 * `add`, then takes off exactly what was sent: a lesson finished during the
 * send stays for the next one. Safe to run twice at once, as the server keeps
 * a lesson once.
 */
export async function sendHeld(
  account: string,
  add: (account: string, packId: string, done: LessonsDone) => Promise<boolean>,
): Promise<void> {
  for (const { id } of listPacks()) {
    const done = parseLessonsDone(readHeld(id));

    if (Object.keys(done).length === 0) {
      continue;
    }

    try {
      if (!(await add(account, id, done))) {
        // Another account has signed in since: this page's lessons stay held.
        return;
      }
    } catch {
      // Offline: they stay held, and are sent the next time.
      return;
    }

    sent.set(
      sentKey(account, id),
      JSON.stringify(
        joinLessons(parseLessonsDone(readSent(account, id)), done),
      ),
    );
    write(id, withoutLessons(parseLessonsDone(readHeld(id)), done));
  }
}
