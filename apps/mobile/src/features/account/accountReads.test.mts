/**
 * Unit tests for whose account the app's reads are: another account signed
 * in is never given what the one before it read, with a signed-out step
 * between them or none.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { QueryClient } from "@tanstack/react-query";

import { readAs, readerOf } from "./accountReads.ts";

const BEST = ["best", "ko-en", "typing-race"];

/** The app's reads once account A has read its best. */
function readByA() {
  const client = new QueryClient();

  readAs(client, "a");
  client.setQueryData(BEST, 77);

  return client;
}

describe("the account's reads", () => {
  it("go when another account signs in with no signed-out step", () => {
    const client = readByA();

    readAs(client, "b");

    assert.equal(client.getQueryData(BEST), undefined);
    assert.equal(readerOf(client), "b");
  });

  it("go when the account signs out", () => {
    const client = readByA();

    readAs(client, undefined);

    assert.equal(client.getQueryData(BEST), undefined);
    assert.equal(readerOf(client), undefined);
  });

  it("stay while the same account is signed in", () => {
    const client = readByA();

    readAs(client, "a");

    assert.equal(client.getQueryData(BEST), 77);
  });

  it("stay when the session comes in after they started", () => {
    const client = new QueryClient();

    client.setQueryData(BEST, 77);
    readAs(client, "a");

    assert.equal(client.getQueryData(BEST), 77);
  });
});
