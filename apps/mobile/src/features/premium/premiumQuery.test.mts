/**
 * Unit tests for how the app keeps the account's premium: the last answer
 * stays while a new read loads or fails and however long no screen shows it,
 * the app back in front reads it again, and one account never sees another's.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";

import {
  focusManager,
  QueryClient,
  QueryObserver,
} from "@tanstack/react-query";

import { premiumQuery } from "./premiumQuery.ts";

const YES = { onSale: true, premium: true };
const NO = { onSale: true, premium: false };

/** A server that gives each answer in turn; null is no connection. */
function fakeServer(...answers: unknown[]) {
  const paths: string[] = [];

  return {
    paths,
    call: (path: string) => {
      paths.push(path);

      const answer = answers.shift() ?? null;

      return answer === null
        ? Promise.reject(new Error("offline"))
        : Promise.resolve(Response.json(answer));
    },
  };
}

/** The device's default time to keep an unwatched answer, which Node's TanStack Query doesn't have. */
const DEVICE_GC_MS = 5 * 60 * 1000;

const newClient = () =>
  new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: DEVICE_GC_MS } },
  });

describe("premiumQuery", () => {
  afterEach(() => focusManager.setFocused(undefined));

  it("reads the premium route", async () => {
    const server = fakeServer(YES);
    const client = newClient();

    assert.deepEqual(await client.query(premiumQuery("u1", server.call)), YES);
    assert.deepEqual(server.paths, ["/api/account/premium"]);
    client.clear();
  });

  it("reads the plan too, and still answers when it isn't sent or can't be read", async () => {
    const full = {
      ...YES,
      trialUsed: true,
      plan: {
        period: "monthly",
        until: "2027-01-27T12:00:00.000Z",
        store: "google",
        renews: false,
      },
    };
    const client = newClient();
    const odd = { ...YES, plan: { ...full.plan, store: "amazon" } };
    const query = premiumQuery("u1", fakeServer(full, YES, odd).call);

    assert.deepEqual(await client.query(query), full);
    assert.deepEqual(await client.query(query), YES);
    assert.deepEqual(await client.query(query), YES);
    client.clear();
  });

  it("keeps the last answer when the next read fails", async () => {
    const server = fakeServer(YES, null, { error: "not premium" });
    const client = newClient();
    const query = premiumQuery("u1", server.call);

    await client.query(query);
    await assert.rejects(client.query(query));
    await assert.rejects(client.query(query));
    assert.deepEqual(client.getQueryData(query.queryKey), YES);
    client.clear();
  });

  it("keeps the last answer for hours with no screen showing it", async (t) => {
    t.mock.timers.enable({ apis: ["setTimeout", "Date"] });

    const client = newClient();
    const query = premiumQuery("u1", fakeServer(YES).call);

    await client.query(query);
    t.mock.timers.tick(24 * 60 * 60 * 1000);
    assert.deepEqual(client.getQueryData(query.queryKey), YES);
    client.clear();
  });

  it("reads it again when the app comes back to the front, showing the last answer meanwhile", async () => {
    const client = newClient();
    const query = premiumQuery("u1", fakeServer(YES, NO).call);

    client.mount();
    await client.query(query);
    focusManager.setFocused(false);

    const observer = new QueryObserver(client, {
      ...query,
      refetchOnMount: false,
    });
    const seen: unknown[] = [];
    const again = new Promise<void>((resolve) => {
      observer.subscribe(({ data, isFetching }) => {
        seen.push(data);

        if (!isFetching && data?.premium === false) {
          resolve();
        }
      });
    });

    focusManager.setFocused(true);
    await again;
    assert.deepEqual(seen.at(0), YES);
    assert.deepEqual(seen.at(-1), NO);
    assert.equal(seen.includes(undefined), false);
    observer.destroy();
    client.unmount();
    client.clear();
  });

  it("never gives one account another's answer", async () => {
    const client = newClient();

    await client.query(premiumQuery("u1", fakeServer(YES).call));
    assert.equal(
      client.getQueryData(premiumQuery("u2", fakeServer().call).queryKey),
      undefined,
    );
    client.clear();
  });
});
