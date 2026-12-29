import {
  heldKeys,
  joinLessons,
  type LessonsDone,
  lessonsDoneKey,
  parseLessonsDone,
  withLessonDone,
  withoutLessons,
} from "@fluency-arcade/core/features/lessons/lessonsDone";
import type { LessonsSend } from "@fluency-arcade/core/features/lessons/lessonsJson";
import { lessonsAddress } from "@fluency-arcade/core/lib/apiAddresses";
import { listPacks } from "@fluency-arcade/core/packs/index";
import type { Topic } from "@fluency-arcade/core/packs/topics";
import {
  MutationObserver,
  mutationOptions,
  type QueryClient,
  queryOptions,
} from "@tanstack/react-query";

import { lessonsQuery } from "./lessonsQuery.ts";

/** The first word of the held lessons' query key. */
const HELD = "heldLessons";

/** The part of AsyncStorage it uses. */
interface LessonStorage {
  getItem: (key: string) => Promise<string | null>;
  setItem: (key: string, value: string) => Promise<void>;
  removeItem: (key: string) => Promise<void>;
}

/** The app's `api`. */
type Call = (
  path: string,
  init?: { method?: string; body?: string; signal?: AbortSignal },
) => Promise<Response>;

/** A change to the lessons stored under one key. */
interface Edit {
  key: string;
  change: (held: LessonsDone) => LessonsDone;
}

/**
 * The word lessons done on this device and not yet on an account (#1481, ADR
 * 0042), as the website's `heldLessons` keeps them: those from before that
 * with no name, which join the account that signs in, and an account's own
 * under its id until they are sent. The storage and the app's `api` are
 * passed in so it can be tested without a device.
 */
export function heldLessons(storage: LessonStorage, call: Call) {
  /** What the storage refused to write, by key: it stays done until the app closes. */
  const refused = new Map<string, LessonsDone>();
  /**
   * What each account was sent while the app runs, by its key. Without it
   * their squares would empty between leaving the device and the account
   * being read again, and stay empty if that read fails.
   */
  const sent = new Map<string, LessonsDone>();

  const read = async (key: string): Promise<LessonsDone> => {
    const kept = refused.get(key);

    if (kept) {
      return kept;
    }

    try {
      return parseLessonsDone(await storage.getItem(key));
    } catch {
      // Storage can't be read: nothing was kept.
      return {};
    }
  };

  // One at a time, each on what the one before left, so none is lost.
  const edits = mutationOptions({
    mutationFn: async ({ key, change }: Edit) => {
      const done = change(await read(key));

      try {
        if (Object.keys(done).length > 0) {
          await storage.setItem(key, JSON.stringify(done));
        } else {
          await storage.removeItem(key);
        }

        refused.delete(key);
      } catch {
        // Storage is full or blocked: the lesson stays done until the app closes.
        refused.set(key, done);
      }
    },
    scope: { id: "held-lessons" },
    networkMode: "always",
  });

  /** Changes what is stored, then has the screens read it again. */
  const edit = async (client: QueryClient, change: Edit) => {
    await new MutationObserver(client, edits).mutate(change);
    await client.invalidateQueries({ queryKey: [HELD] });
  };

  /** The pack's done lessons this device knows of for the account: those with no name, its own unsent ones and those sent while the app runs. */
  const query = (packId: string, account: string) =>
    queryOptions({
      queryKey: [HELD, packId, account],
      queryFn: async () => {
        const own = lessonsDoneKey(packId, account);
        const [unnamed, unsent] = await Promise.all([
          read(lessonsDoneKey(packId)),
          read(own),
        ]);

        // `sent` last: a lesson that left the storage during these reads is in it.
        return joinLessons(joinLessons(unnamed, unsent), sent.get(own) ?? {});
      },
      // From the device itself: no connection to wait for.
      networkMode: "always",
    });

  /**
   * Sends the account what this device holds with no name and its own, in
   * every pack, then takes off exactly what was sent: a lesson finished
   * meanwhile stays for the next one. Safe to run twice at once, as the
   * server keeps a lesson once. Never rejects.
   */
  const send = async (client: QueryClient, account: string) => {
    for (const { packId, key } of heldKeys(account)) {
      const done = await read(key);

      if (Object.keys(done).length === 0) {
        continue;
      }

      try {
        await call(lessonsAddress(packId), {
          method: "POST",
          body: JSON.stringify({ account, done } satisfies LessonsSend),
        });
      } catch {
        // Offline, or refused as another account has signed in: they stay held, and are sent the next time.
        return;
      }

      const own = lessonsDoneKey(packId, account);

      sent.set(own, joinLessons(sent.get(own) ?? {}, done));
      await edit(client, { key, change: (held) => withoutLessons(held, done) });
      // Not waited for: `sent` stands until it answers.
      void client.invalidateQueries({
        queryKey: lessonsQuery(packId, call).queryKey,
      });
    }
  };

  return {
    query,
    send,
    /** Removes a deleted account's own lessons from the device, in every pack: nobody can sign in to send them. */
    forget: async (client: QueryClient, account: string) => {
      const own = listPacks().map(({ id }) => lessonsDoneKey(id, account));

      await Promise.all(
        own.map((key) => edit(client, { key, change: () => ({}) })),
      );
    },
    /** Counts a lesson as done for the account that did it, then sends it. */
    finish: async (
      client: QueryClient,
      lesson: { account: string; packId: string; topic: Topic; n: number },
    ) => {
      const { account, packId, topic, n } = lesson;

      await edit(client, {
        key: lessonsDoneKey(packId, account),
        change: (held) => withLessonDone(held, topic, n),
      });
      await send(client, account);
    },
  };
}
