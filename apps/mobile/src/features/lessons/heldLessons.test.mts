/**
 * Unit tests for the word lessons a phone holds until they are on the
 * account (#1481), with the phone's storage and the server stubbed.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";

import {
  type LessonsDone,
  lessonsDoneKey,
  parseLessonsDone,
} from "@fluency-arcade/core/features/lessons/lessonsDone";
import { lessonsSendFromJson } from "@fluency-arcade/core/features/lessons/lessonsJson";
import {
  onlineManager,
  QueryClient,
  QueryObserver,
} from "@tanstack/react-query";

import { heldLessons } from "./heldLessons.ts";
import { lessonsQuery } from "./lessonsQuery.ts";

const PACK = "ko-en";
const clients: QueryClient[] = [];

/** A phone's storage, each call taking a moment. */
function phone() {
  const kept = new Map<string, string>();
  const moment = () => new Promise((resolve) => setImmediate(resolve));

  return {
    kept,
    full: false,
    async getItem(key: string) {
      await moment();

      return kept.get(key) ?? null;
    },
    async setItem(key: string, value: string) {
      await moment();

      if (this.full) {
        throw new Error("disk full");
      }

      kept.set(key, value);
    },
    async removeItem(key: string) {
      await moment();
      kept.delete(key);
    },
  };
}

/** The server's lessons route: what each account has done, by account and pack. */
function server() {
  const done = new Map<string, LessonsDone>();

  return {
    done,
    sends: [] as [string, string, LessonsDone][],
    offline: false,
    /** The account the session is; any when null. */
    session: null as string | null,
    onSend: async () => {},
    async call(path: string, init?: { body?: BodyInit | null }) {
      if (this.offline) {
        throw new Error("offline");
      }

      const body = typeof init?.body === "string" ? init.body : "null";
      const sent = lessonsSendFromJson(JSON.parse(body));
      const packId = path.split("/").at(-2) ?? "";

      if (!sent) {
        return Response.json({ done: done.get(packId) ?? {} });
      }

      if (this.session !== null && this.session !== sent.account) {
        throw new Error("409");
      }

      this.sends.push([sent.account, packId, sent.done]);
      await this.onSend();

      return new Response(null, { status: 204 });
    },
  };
}

/** The app opened on a phone: nothing kept but what the phone's storage has. */
function open(
  storage: ReturnType<typeof phone>,
  web: ReturnType<typeof server>,
) {
  const client = new QueryClient();
  const lessons = heldLessons(storage, (...sent) => web.call(...sent));

  clients.push(client);

  return {
    client,
    lessons,
    finish: (account: string, n: number, packId = PACK) =>
      lessons.finish(client, { account, packId, topic: "food", n }),
    send: (account: string) => lessons.send(client, account),
    shown: (account: string, packId = PACK) =>
      client.query({ ...lessons.query(packId, account), staleTime: 0 }),
  };
}

async function waitFor(done: () => boolean) {
  while (!done()) {
    await new Promise((resolve) => setImmediate(resolve));
  }
}

/** What the phone's storage has of a pack's lessons: an account's own, or those with no name. */
const held = (
  { kept }: ReturnType<typeof phone>,
  account: string | null,
  packId = PACK,
) => parseLessonsDone(kept.get(lessonsDoneKey(packId, account)) ?? null);

afterEach(() => {
  onlineManager.setOnline(true);

  for (const client of clients.splice(0)) {
    client.clear();
  }
});

describe("a finished lesson", () => {
  it("whose send fails is kept through a full close, and sent the next time LESSONS opens", async () => {
    const storage = phone();
    const web = server();

    web.offline = true;
    await open(storage, web).finish("a", 1);
    assert.deepEqual(held(storage, "a"), { food: [1] });

    web.offline = false;

    const app = open(storage, web);

    assert.deepEqual(await app.shown("a"), { food: [1] });
    await app.send("a");
    assert.deepEqual(web.sends, [["a", PACK, { food: [1] }]]);
    assert.equal(storage.kept.size, 0);
  });

  it("counts at once with no connection, and the send that fails ends", async () => {
    const storage = phone();
    const web = server();

    web.offline = true;
    onlineManager.setOnline(false);

    const app = open(storage, web);

    await app.finish("a", 1);
    assert.deepEqual(await app.shown("a"), { food: [1] });
  });

  it("is kept beside another finished at the same moment", async () => {
    const storage = phone();
    const web = server();

    web.offline = true;

    const app = open(storage, web);

    await Promise.all([app.finish("a", 1), app.finish("a", 2)]);
    assert.deepEqual(held(storage, "a"), { food: [1, 2] });
  });

  it("stays done until the app closes when the phone's storage is full, and is sent", async () => {
    const storage = phone();
    const web = server();

    storage.full = true;
    web.offline = true;

    const app = open(storage, web);

    await app.finish("a", 1);
    await app.finish("a", 2);
    assert.deepEqual(await app.shown("a"), { food: [1, 2] });

    web.offline = false;
    await app.send("a");
    assert.deepEqual(web.sends, [["a", PACK, { food: [1, 2] }]]);
    await app.send("a");
    assert.equal(web.sends.length, 1);
  });
});

describe("sending the held lessons", () => {
  it("adds those from before the account held them, in every pack, then takes them off the phone", async () => {
    const storage = phone();
    const web = server();

    storage.kept.set(lessonsDoneKey(PACK), '{"food":[1,2]}');
    storage.kept.set(lessonsDoneKey("es-en"), '{"home":[3]}');

    const app = open(storage, web);

    assert.deepEqual(await app.shown("a"), { food: [1, 2] });
    await app.send("a");
    assert.deepEqual(
      new Set(web.sends),
      new Set([
        ["a", PACK, { food: [1, 2] }],
        ["a", "es-en", { home: [3] }],
      ]),
    );
    assert.equal(storage.kept.size, 0);

    // Sent, they are the first account's: no other gets them.
    await app.send("b");
    assert.equal(web.sends.length, 2);
    assert.deepEqual(await app.shown("b"), {});
  });

  it("never gives one account's unsent lesson to the next, and sends it once the first is back", async () => {
    const storage = phone();
    const web = server();

    web.offline = true;
    await open(storage, web).finish("a", 1);
    web.offline = false;

    const app = open(storage, web);

    await app.send("b");
    assert.deepEqual(web.sends, []);
    assert.deepEqual(await app.shown("b"), {});

    await app.send("a");
    assert.deepEqual(web.sends, [["a", PACK, { food: [1] }]]);
  });

  it("keeps a lesson the server refused, as another account is signed in there", async () => {
    const storage = phone();
    const web = server();

    web.session = "b";
    await open(storage, web).finish("a", 1);
    assert.deepEqual(held(storage, "a"), { food: [1] });
    assert.deepEqual(web.sends, []);
  });

  it("keeps a lesson finished during the send for the next one", async () => {
    const storage = phone();
    const web = server();
    const app = open(storage, web);

    web.onSend = async () => {
      web.onSend = () => Promise.resolve();
      web.offline = true;
      await app.finish("a", 2);
    };

    await app.finish("a", 1);
    assert.deepEqual(held(storage, "a"), { food: [2] });
    assert.deepEqual(await app.shown("a"), { food: [1, 2] });
  });

  it("has the account read again once it has the lesson", async () => {
    const web = server();
    const app = open(phone(), web);
    const read = lessonsQuery(PACK, (path) => web.call(path));
    const stop = new QueryObserver(app.client, read).subscribe(() => {});

    await app.client.query(read);

    web.onSend = () => {
      web.done.set(PACK, { food: [1, 2] });

      return Promise.resolve();
    };

    await app.finish("a", 2);
    await waitFor(() => !app.client.isFetching());
    stop();
    assert.deepEqual(app.client.getQueryData(read.queryKey), {
      done: { food: [1, 2] },
    });
  });

  it("never empties a square on the way, though the account isn't read again", async () => {
    const storage = phone();
    const web = server();
    const app = open(storage, web);
    const seen: (LessonsDone | undefined)[] = [];
    const stop = new QueryObserver(
      app.client,
      app.lessons.query(PACK, "a"),
    ).subscribe(({ data }) => void seen.push(data));

    await app.finish("a", 1);
    await app.shown("a");
    stop();

    const first = seen.findIndex((done) => done?.food);

    assert.notEqual(first, -1);
    assert.deepEqual(
      seen.slice(first).filter((done) => !done?.food?.includes(1)),
      [],
    );
  });
});

describe("an account that is deleted", () => {
  it("leaves none of its own lessons on the phone, in any pack, and every other one there", async () => {
    const storage = phone();
    const web = server();
    const app = open(storage, web);

    web.offline = true;
    storage.kept.set(lessonsDoneKey(PACK), '{"food":[3]}');
    await app.finish("a", 1);
    await app.finish("a", 1, "es-en");
    await app.finish("b", 2);
    await app.lessons.forget(app.client, "a");

    assert.deepEqual(
      new Set(storage.kept.keys()),
      new Set([lessonsDoneKey(PACK), lessonsDoneKey(PACK, "b")]),
    );
    assert.deepEqual(held(storage, null), { food: [3] });
    assert.deepEqual(held(storage, "b"), { food: [2] });
  });
});
