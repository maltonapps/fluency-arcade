/**
 * Unit tests for what the Wordbook remembers per language.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";

import { NO_FILTERS } from "@fluency-arcade/core/features/wordbook/wordbookFilter";

import { parseMemory, storedMemory, writeMemory } from "./wordbookMemory.ts";

const OFFER = { tiers: [1, 2], topics: ["food", "home"] as const };

describe("parseMemory", () => {
  it("restores the search and filters", () => {
    assert.deepEqual(
      parseMemory(
        JSON.stringify({ text: "ca", game: "gap", tier: 2, topic: "food" }),
        OFFER,
      ),
      { ...NO_FILTERS, text: "ca", game: "gap", tier: 2, topic: "food" },
    );
  });

  it("drops what an old tab stored that the Wordbook no longer has", () => {
    assert.deepEqual(
      parseMemory(
        JSON.stringify({
          text: "",
          game: "typing",
          when: "7",
          run: "3",
          order: "most",
        }),
        OFFER,
      ),
      { ...NO_FILTERS, game: "typing" },
    );
  });

  it("drops a tier the pack doesn't have", () => {
    assert.equal(parseMemory(JSON.stringify({ tier: 9 }), OFFER).tier, "all");
  });

  it("drops a topic the pack doesn't offer, or doesn't exist", () => {
    assert.equal(
      parseMemory(JSON.stringify({ topic: "travel" }), OFFER).topic,
      "all",
    );
    assert.equal(
      parseMemory(JSON.stringify({ topic: "space" }), OFFER).topic,
      "all",
    );
  });

  it("starts fresh on nothing stored or something unreadable", () => {
    assert.deepEqual(parseMemory(null, OFFER), NO_FILTERS);
    assert.deepEqual(parseMemory("{oops", OFFER), NO_FILTERS);
    assert.deepEqual(parseMemory("3", OFFER), NO_FILTERS);
  });
});

describe("writeMemory", () => {
  const kept = new Map<string, string>();

  before(() => {
    Object.assign(globalThis, {
      window: {
        localStorage: {
          getItem: (key: string) => kept.get(key) ?? null,
          setItem: (key: string, value: string) => kept.set(key, value),
          removeItem: (key: string) => kept.delete(key),
        },
      },
    });
  });

  after(() => {
    Reflect.deleteProperty(globalThis, "window");
  });

  const searched = (packId: string, account?: string) =>
    parseMemory(storedMemory(packId, account), OFFER).text;

  it("keeps an account's search from another account, and from nobody's", () => {
    writeMemory("es-en", { ...NO_FILTERS, text: "secreto" }, "anna");

    assert.equal(searched("es-en", "anna"), "secreto");
    assert.equal(searched("es-en", "bert"), "");
    assert.equal(searched("es-en"), "");
  });

  it("forgets only the account's own", () => {
    writeMemory("es-en", { ...NO_FILTERS, text: "agua" }, "anna");
    writeMemory("es-en", { ...NO_FILTERS, text: "casa" }, "bert");
    writeMemory("es-en", null, "anna");

    assert.equal(searched("es-en", "anna"), "");
    assert.equal(searched("es-en", "bert"), "casa");
  });

  it("keeps today's site's search where it was", () => {
    writeMemory("es-en", { ...NO_FILTERS, text: "agua" });

    assert.ok(kept.has("word-duel:wordbook:es-en"));
  });
});
